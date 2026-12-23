import type { Embed } from '../../llm/embedder.ts'
import { similarity } from '../../llm/similarity.ts'
import { COLOR_CONCEPTS, CONCEPTS, type Concept, type ConceptId } from './concepts.ts'
import type { Color, FlagSpec, Layout, Part, PartKind, Position } from './flags.ts'

type Slot = 'first' | 'mid' | 'last'
interface Field { color: Color; slot?: Slot }
/** What has been understood so far, carried from one message to the next. */
export interface Draft { layout?: Layout; stripeCount?: number; field: Field[]; parts: Part[] }
export const EMPTY_DRAFT: Draft = { field: [], parts: [] }

export type WordTag = 'color' | 'number' | 'position' | 'negation' | 'model' | 'skip'
export interface Match { id: ConceptId; label: string; example: string; score: number }
/** Everything the "how it's thinking" panel shows for one phrase. All values are the real ones. */
export interface Step {
  phrase: string
  words: { text: string; tag: WordTag }[]
  modelInput?: string
  tokens: string[]
  vector: number[]
  matches: Match[]
  accepted: boolean
  decidedBy: 'model' | 'rule' | 'nobody'
  effect: string
  spec: FlagSpec
}
export interface Reading { steps: Step[]; draft: Draft; ms: number }

export const THRESHOLD = 0.45

const COLORS: Record<string, Color> = {
  red: 'red', crimson: 'red', scarlet: 'red', maroon: 'maroon', burgundy: 'maroon', carmine: 'maroon', orange: 'orange', saffron: 'orange',
  yellow: 'yellow', gold: 'yellow', golden: 'yellow', green: 'green', blue: 'blue', navy: 'blue', turquoise: 'lightblue', cyan: 'lightblue',
  teal: 'lightblue', aqua: 'lightblue', black: 'black', white: 'white', purple: 'purple', violet: 'purple', brown: 'brown', grey: 'grey', gray: 'grey',
}
const NUMBERS: Record<string, number> = { one: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, both: 2 }
const POSITIONS = new Set(['top', 'upper', 'bottom', 'lower', 'left', 'right', 'middle', 'center', 'centre', 'central', 'centered', 'corner', 'outer', 'outside', 'sides', 'ends', 'hoist'])
const NEGATIONS = new Set(['no', 'not', 'without', "isn't", "doesn't", "aren't", 'never', 'remove'])
const SKIP = new Set("a an the of in on at is are was it its it's to from by for as flag flags country this that these there there's which one ones color colour colored coloured colors colours all i see i'd say very big small large little thin thick wide wider side half third part inside within also just really so actually equal equally sized be should think looks look made up next going goes first second last each other same through across like kind some where".split(' '))

const COLOR_WORD = `(?:(?:light|sky|pale|dark|bright|navy|deep)\\s+)?(?:${Object.keys(COLORS).join('|')})`
const SPLIT = new RegExp(`\\s*(?:[.;:,!?\\n]+|\\b(?:and|with|then|plus(?! (?:sign|shape|symbol))|but|has|have|having|featuring|followed by|above|over|below|under|underneath)\\b|\\bon (?=(?:an? |the )?${COLOR_WORD}\\b))\\s*`, 'g')

interface Phrase { text: string; slot?: Slot; hint?: Layout }

function splitPhrases(text: string): Phrase[] {
  const src = text.toLowerCase().replace(/[’‘]/g, "'").replace(/-/g, ' ').replace(/\s+/g, ' ').trim()
  const out: Phrase[] = []
  let at = 0, nextSlot: Slot | undefined, nextHint: Layout | undefined
  const push = (raw: string, slot?: Slot, hint?: Layout) => {
    if (raw.trim()) out.push({ text: raw.trim(), slot: nextSlot ?? slot, hint: nextHint ?? hint })
    nextSlot = nextHint = undefined
  }
  for (const m of src.matchAll(SPLIT)) {
    const sep = m[0].trim()
    const above = /^(above|over)$/.test(sep), below = /^(below|under|underneath)$/.test(sep)
    push(src.slice(at, m.index), above ? 'first' : below ? 'last' : undefined, above || below ? 'horizontal' : undefined)
    if (above || below) { nextSlot = above ? 'last' : 'first'; nextHint = 'horizontal' }
    at = m.index! + m[0].length
  }
  push(src.slice(at))
  return out
}

function tagWords(phrase: string) {
  const raw = phrase.match(/[a-z']+|\d+/g) ?? []
  const words: { text: string; tag: WordTag; color?: Color; n?: number }[] = []
  for (let i = 0; i < raw.length; i++) {
    const w = raw[i], next = COLORS[raw[i + 1]]
    if (next && /^(light|sky|pale|dark|bright|navy|deep)$/.test(w)) {
      const color: Color = /light|sky|pale/.test(w) && next === 'blue' ? 'lightblue' : w === 'dark' && next === 'red' ? 'maroon' : next
      words.push({ text: `${w} ${raw[++i]}`, tag: 'color', color })
    } else if (COLORS[w]) words.push({ text: w, tag: 'color', color: COLORS[w] })
    else if (NUMBERS[w] || /^\d$/.test(w)) words.push({ text: w, tag: w === 'one' && i > 0 ? 'skip' : 'number', n: NUMBERS[w] ?? Number(w) })
    else if (NEGATIONS.has(w)) words.push({ text: w, tag: 'negation' })
    else if (POSITIONS.has(w)) words.push({ text: w, tag: 'position' })
    else words.push({ text: w, tag: SKIP.has(w) ? 'skip' : 'model' })
  }
  return words
}

const listed = (c: Color[]) => c.join(', ').replace('lightblue', 'light blue')

function orderField(field: Field[]): Color[] {
  const pick = (s?: Slot) => field.filter((f) => f.slot === s).map((f) => f.color)
  const rest = pick(undefined), mid = pick('mid'), half = Math.ceil(rest.length / 2)
  return [...pick('first'), ...rest.slice(0, half), ...mid, ...rest.slice(half), ...pick('last')]
}

export function toSpec(d: Draft): FlagSpec {
  const colors = orderField(d.field)
  while (colors.length < (d.stripeCount ?? 1)) colors.push('unknown')
  const layout = colors.length === 1 ? 'solid' : d.layout && d.layout !== 'solid' ? d.layout : 'horizontal'
  return { layout, colors, parts: d.parts }
}

let conceptVectors: Promise<Map<string, number[]>> | undefined
export function prepareConcepts(embed: Embed) {
  return (conceptVectors ??= (async () => {
    const examples = [...new Set([...CONCEPTS, ...COLOR_CONCEPTS].flatMap((c) => c.examples))]
    const { vectors } = await embed(examples)
    return new Map(examples.map((e, i) => [e, vectors[i]]))
  })())
}

function rank(vector: number[], concepts: Concept[], known: Map<string, number[]>): Match[] {
  return concepts.map(({ id, label, examples }) => examples
    .map((example) => ({ id, label, example, score: similarity(vector, known.get(example)!) }))
    .reduce((a, b) => (b.score > a.score ? b : a)))
    .sort((a, b) => b.score - a.score)
}

/** Reads one message phrase by phrase, recording how each decision was made. */
export async function read(message: string, start: Draft, embed: Embed): Promise<Reading> {
  const known = await prepareConcepts(embed)
  let text = message
  const draft: Draft = structuredClone(start)
  // "from top to bottom" / "left to right" give the direction, not a place.
  if (/top to bottom/i.test(text)) draft.layout = 'horizontal'
  if (/left to right/i.test(text)) draft.layout = 'vertical'
  text = text.replace(/\b(from |going )?(top to bottom|left to right)\b/gi, ',')

  const phrases = splitPhrases(text).map((p) => {
    const words = tagWords(p.text)
    const likened = !words.some((w) => w.tag === 'color') && p.text.match(/\b(?:colou?rs? of|colou?r as|same colou?r as)\s+(.+)/)
    const needsModel = words.some((w) => w.tag === 'model')
    const input = likened ? likened[1] : words.filter((w) => w.tag === 'model').map((w) => w.text).join(' ')
    return { ...p, words, likened: !!likened, input: needsModel ? input : undefined }
  })
  const inputs = phrases.flatMap((p) => p.input ?? [])
  const result = inputs.length ? await embed(inputs) : { vectors: [], tokens: [], ms: 0 }

  const base = start.field
  let fresh: Field[] = []
  let last: Part | undefined
  let inputIndex = 0
  const countedNow = new Set<PartKind>()
  const steps: Step[] = []

  const addField = (add: Field[]) => {
    fresh.push(...add)
    if (fresh.length === 1 && base.length > 1) {
      const colors = orderField(base), slot = fresh[0].slot
      if (slot) {
        colors[slot === 'first' ? 0 : slot === 'last' ? colors.length - 1 : Math.floor(colors.length / 2)] = fresh[0].color
        draft.field = colors.map((color) => ({ color }))
      } else draft.field = [...base, ...fresh]
    } else draft.field = [...fresh]
  }

  for (const p of phrases) {
    const has = (...ws: string[]) => p.words.some((w) => w.tag === 'position' && ws.includes(w.text))
    let colors = p.words.flatMap((w) => w.color ?? [])
    const n = p.words.find((w) => w.tag === 'number')?.n
    const negated = p.words.some((w) => w.tag === 'negation')
    let vector: number[] = [], tokens: string[] = [], matches: Match[] = []
    if (p.input) {
      vector = result.vectors[inputIndex]
      tokens = result.tokens[inputIndex++]
      matches = rank(vector, p.likened ? COLOR_CONCEPTS : CONCEPTS, known)
    }
    const accepted = !!matches[0] && matches[0].score >= THRESHOLD
    let concept = accepted ? matches[0].id : undefined
    const effects: string[] = []

    if (concept?.startsWith('color:')) {
      colors = [concept.slice(6) as Color]
      effects.push(`understood the color as ${listed(colors)}`)
      concept = undefined
    }
    // Position words settle which cross is meant.
    if (concept === 'nordic' && has('middle', 'center', 'centre', 'central', 'centered')) concept = 'plus'

    const outer = has('outer', 'outside', 'sides', 'ends')
    const slot: Slot | undefined = p.slot ?? (has('top', 'upper', 'left') ? 'first' : has('bottom', 'lower', 'right') ? 'last' : has('middle', 'center', 'centre', 'central') ? 'mid' : undefined)
    const pos: Position | undefined = has('corner') || (has('top', 'upper') && has('left')) ? 'canton' : has('left', 'hoist') ? 'hoist' : has('middle', 'center', 'centre', 'central', 'centered') ? 'center' : undefined

    const paintField = () => {
      if (!colors.length) return
      const twice = n === 2 && colors.length === 1
      addField(outer ? [{ color: colors[0], slot: 'first' }, { color: colors[0], slot: 'last' }]
        : twice ? [{ color: colors[0] }, { color: colors[0] }]
        : colors.map((color) => ({ color, slot: colors.length === 1 ? slot : undefined })))
      last = undefined
      effects.push(`painted ${listed(colors)}${slot && colors.length === 1 ? { first: ' first', mid: ' in the middle', last: ' last' }[slot] : ''}`)
    }

    if (negated) {
      if (concept && draft.parts.some((x) => x.kind === concept)) {
        draft.parts = draft.parts.filter((x) => x.kind !== concept)
        effects.push(`removed the ${concept}`)
      } else effects.push('noted something that is not there')
    } else if (concept === 'horizontal' || concept === 'vertical' || concept === 'stripes') {
      if (concept !== 'stripes') { draft.layout = concept; effects.push(`set ${concept} stripes`) }
      if (n && n > 1 && !(n === 2 && colors.length === 1)) { draft.stripeCount = n; effects.push(`made room for ${n}`) }
      paintField()
      if (!effects.length) effects.push('expecting stripes')
    } else if (concept === 'background' || concept === 'solid') {
      paintField()
      if (!effects.length) effects.push('waiting for a background color')
    } else if (concept === 'outline') {
      if (last && colors[0]) { last.outline = colors[0]; effects.push(`outlined the ${last.kind} in ${listed([colors[0]])}`) }
      else effects.push('found an outline, but nothing to put it on')
    } else if (concept) {
      const kind = concept as PartKind
      let part = draft.parts.find((x) => x.kind === kind)
      const isCross = kind === 'nordic' || kind === 'plus' || kind === 'saltire'
      if (!part) {
        if (isCross) draft.parts = draft.parts.filter((x) => !['nordic', 'plus', 'saltire'].includes(x.kind))
        draft.parts.push((part = { kind }))
      }
      if (colors[0]) part.color = colors[0]
      if (isCross && colors[1]) part.outline = colors[1]
      if (kind === 'star') {
        part.count = countedNow.has(kind) ? (part.count ?? 1) + (n ?? 1) : n ?? part.count
        countedNow.add(kind)
      }
      if (pos) part.pos = pos
      last = part
      effects.push(`added ${n && n > 1 ? n : 'a'} ${colors[0] ? listed([colors[0]]) + ' ' : ''}${matches[0].label.toLowerCase()}`)
    } else if (colors.length) {
      if (last && !last.color) { last.color = colors[0]; effects.push(`colored the ${last.kind} ${listed([colors[0]])}`) }
      else {
        const hint = p.hint ?? (has('top', 'bottom', 'upper', 'lower') ? 'horizontal' : has('left', 'right') ? 'vertical' : undefined)
        if (hint) draft.layout = hint
        paintField()
      }
    } else if (last && pos) { last.pos = pos; effects.push(`moved the ${last.kind}`) }

    steps.push({
      phrase: p.text,
      words: p.words.map(({ text, tag }) => ({ text, tag })),
      modelInput: p.input, tokens, vector, matches: matches.slice(0, 3), accepted,
      decidedBy: accepted ? 'model' : effects.length ? 'rule' : 'nobody',
      effect: effects.join(', ') || "didn't recognise this, so nothing changed",
      spec: structuredClone(toSpec(draft)),
    })
  }
  return { steps, draft, ms: result.ms }
}
