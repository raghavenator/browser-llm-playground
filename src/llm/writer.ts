import { AutoModelForCausalLM, AutoTokenizer, DynamicCache, Tensor, type ProgressInfo } from '@huggingface/transformers'
import { TEMPERATURES, VOCABULARY, type Temperature } from './temperature.ts'

export const WRITER_ID = 'Xenova/llama2.c-stories15M'
export type Odds = Record<Temperature, number>

export interface Option { word: string; odds: Odds }
export interface Written { text: string; chance: number }
export interface Question { ids: number[]; pieces: string[]; options: Option[]; ms: number }
export interface Answer { ids: number[]; guess: Option; picked: Option }
export interface Writer {
  start(opening: string): Promise<number[]>
  /** Writes on until it reaches a word worth guessing. */
  write(ids: number[], temperature: Temperature): Promise<{ written: Written[]; question: Question }>
  /** Scores the player's guess and adds it to the story. Also picks the word the AI would have written. */
  answer(ids: number[], guess: string, temperature: Temperature): Promise<Answer>
}

const NAMES = Object.keys(TEMPERATURES) as Temperature[]
const OPTIONS = 10, MAX_PIECES = 6
const MIN_WORDS = 5, MAX_WORDS = 16
// Too easy or dull to stop and ask about.
const PLAIN = new Set('a an the and or but so to of in on at up for with it its is was were are be been had has have he she they his her their him them i you we my your that this as not did do from by one there then when who what if out all some very too said would could'.split(' '))

interface State { logits: Float32Array; past: DynamicCache; length: number }

/** Loads a 15M-parameter story writer (8-bit, CPU). Works in a browser worker and in Node. */
export async function loadWriter(
  device: 'wasm' | 'cpu', onProgress?: (p: ProgressInfo) => void, random: () => number = Math.random,
): Promise<Writer> {
  const [tokenizer, model] = await Promise.all([
    AutoTokenizer.from_pretrained(WRITER_ID, { progress_callback: onProgress }),
    AutoModelForCausalLM.from_pretrained(WRITER_ID, {
      dtype: 'q8', device, progress_callback: onProgress, session_options: { intraOpNumThreads: 1 },
    }) as Promise<any>,
  ])
  const pieces: string[] = []
  tokenizer.get_vocab().forEach((id, piece) => { pieces[id] = piece })
  const startsWord = pieces.map((p) => /^▁[a-z]/i.test(p))
  // A word goes on through letters, apostrophes and hyphens; anything else ends it.
  const continuesWord = pieces.map((p) => /^['’-]?[\p{L}]*$/u.test(p) && p !== '')

  async function read(id: number, from?: State): Promise<State> {
    const length = (from?.length ?? 0) + 1
    const out = await model({
      input_ids: new Tensor('int64', BigInt64Array.of(BigInt(id)), [1, 1]),
      attention_mask: new Tensor('int64', new BigInt64Array(length).fill(1n), [1, length]),
      ...(from && { past_key_values: from.past }),
    })
    const logits = (out.logits.data as Float32Array).slice(-VOCABULARY)
    logits.fill(-Infinity, 0, 3) // never end the story or start another
    // A fresh cache each time, so several words can be tried from the same point.
    const past = new DynamicCache(Object.fromEntries(Object.entries(out).filter(([k]) => k.startsWith('present'))
      .map(([k, v]) => [k.replace('present', 'past_key_values'), v as Tensor])))
    return { logits, past, length }
  }

  // The 8-bit model is less accurate when it reads many pieces at once, so it reads one at a time
  // and remembers how far it got.
  let kept: { ids: number[]; state?: State } = { ids: [] }
  async function readStory(ids: number[]) {
    let { state } = kept
    let done = kept.ids.length
    if (done > ids.length || kept.ids.some((id, i) => id !== ids[i])) { state = undefined; done = 0 }
    for (const id of ids.slice(done)) state = await read(id, state)
    kept = { ids: [...ids], state }
    return state!
  }

  function softmax(logits: Float32Array, name: Temperature) {
    const t = TEMPERATURES[name]
    let max = -Infinity, sum = 0
    for (const v of logits) if (v > max) max = v
    const probs = logits.map((v) => Math.exp((v - max) / t))
    for (const v of probs) sum += v
    return probs.map((v) => v / sum)
  }
  const all = (s: State) => NAMES.map((n) => softmax(s.logits, n))
  const top = (v: Float32Array, allowed: (i: number) => boolean, count: number) => {
    const best: number[] = []
    v.forEach((x, i) => {
      if (!allowed(i) || (best.length === count && x <= v[best[count - 1]])) return
      best.splice(best.findIndex((b) => v[b] < x) >>> 0, 0, i)
      if (best.length > count) best.pop()
    })
    return best
  }
  const sample = (probs: Float32Array, allowed: (i: number) => boolean = () => true) => {
    let total = 0
    probs.forEach((p, i) => { if (allowed(i)) total += p })
    let left = random() * total, last = 0
    for (let i = 0; i < probs.length; i++) if (allowed(i) && probs[i] > 0) { last = i; left -= probs[i]; if (left <= 0) break }
    return last
  }
  const wordOf = (ids: number[]) => ids.map((i) => pieces[i]).join('').replaceAll('▁', '')
  const toOdds = (values: number[]) => Object.fromEntries(NAMES.map((n, i) => [n, values[i]])) as Odds

  /** Chance of exactly this word: every piece in turn, and then the word ending. */
  async function follow(state: State, first: ReturnType<typeof all>, ids: number[], next: (s: State) => number | undefined) {
    const word = [ids[0]]
    let odds = first.map((p) => p[ids[0]]), s = await read(ids[0], state)
    for (let id = next(s); id !== undefined && word.length < MAX_PIECES; id = next(s)) {
      odds = all(s).map((p, i) => p[id!] * odds[i])
      word.push(id)
      s = await read(id, s)
    }
    const ending = all(s).map((p) => p.reduce((sum, v, i) => (continuesWord[i] ? sum : sum + v), 0))
    return { ids: word, option: { word: wordOf(word), odds: toOdds(odds.map((o, i) => o * ending[i])) } }
  }
  const spelled = (state: State, first: ReturnType<typeof all>, ids: number[]) => {
    let at = 1
    return follow(state, first, ids, () => ids[at++])
  }

  async function options(state: State) {
    const first = all(state), list: Option[] = []
    for (const id of top(state.logits, (i) => startsWord[i], OPTIONS + 4)) {
      const { option } = await follow(state, first, [id], (s) => {
        const [best] = top(s.logits, () => true, 1)
        return continuesWord[best] ? best : undefined
      })
      if (!list.some((o) => o.word.toLowerCase() === option.word.toLowerCase())) list.push(option)
    }
    return list.sort((a, b) => b.odds.Medium - a.odds.Medium).slice(0, OPTIONS)
  }

  return {
    async start(opening) { return tokenizer(opening).input_ids.tolist()[0].map(Number) },

    async write(start, temperature) {
      const ids = [...start], written: Written[] = []
      let state = await readStory(ids)
      for (;;) {
        const probs = softmax(state.logits, 'Medium')
        const [best] = top(probs, () => true, 1)
        const plain = !startsWord[best] || PLAIN.has(wordOf([best]).toLowerCase()) || /[A-Z]/.test(pieces[best])
        const unsure = probs[best] > 0.12 && probs[best] < 0.75
        const atEdge = !continuesWord[best] // don't stop halfway through a word
        if (atEdge && written.length >= MIN_WORDS && ((unsure && !plain) || (written.length >= MAX_WORDS && startsWord[best]))) {
          const began = performance.now()
          const list = await options(state)
          return { written, question: { ids, pieces: ids.slice(1).map((i) => pieces[i]), options: list, ms: performance.now() - began } }
        }
        const chances = softmax(state.logits, temperature)
        // The first new piece must start something new, not change the player's word (“play” to “playing”).
        const id = sample(chances, written.length ? undefined : (i) => !continuesWord[i]), chance = chances[id]
        const before = tokenizer.decode(ids, { skip_special_tokens: true })
        ids.push(id)
        const text = tokenizer.decode(ids, { skip_special_tokens: true }).slice(before.length)
        // Pieces of one word are shown as one word, with their chances multiplied.
        const last = written.at(-1)
        if (last && !/^\s/.test(text)) { last.text += text; if (continuesWord[id]) last.chance *= chance }
        else written.push({ text, chance })
        state = await readStory(ids)
      }
    },

    async answer(ids, guess, temperature) {
      const state = await readStory(ids), first = all(state)
      const lower = guess.toLowerCase()
      const spellings = [...new Set([guess, lower, lower[0].toUpperCase() + lower.slice(1)])]
      const scored: Awaited<ReturnType<typeof spelled>>[] = []
      for (const s of spellings) {
        const word = tokenizer(s, { add_special_tokens: false }).input_ids.tolist()[0].map(Number)
        const { ids, option } = await spelled(state, first, word)
        scored.push({ ids, option: { ...option, word: s } })
      }
      // Fix the capitals only when the AI recognises the word here, as with names.
      const chosen = scored.reduce((a, b) => (b.option.odds.Medium > Math.max(a.option.odds.Medium, 0.001) ? b : a))
      const picked = await follow(state, first, [sample(first[NAMES.indexOf(temperature)], (i) => startsWord[i])], (s) => {
        const id = sample(softmax(s.logits, temperature))
        return continuesWord[id] ? id : undefined
      })
      return { ids: [...ids, ...chosen.ids], guess: chosen.option, picked: picked.option }
    },
  }
}
