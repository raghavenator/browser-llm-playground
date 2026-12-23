import type { Fit, Judge } from '../../llm/judge.ts'
import type { Case } from './cases.ts'

export const MAX_STATEMENTS = 6
export const MAX_OBJECTIONS = 3
/** Above this, a statement counts as contradicting an exhibit. */
export const CLASH = 0.85
export const START_DOUBT = 20
const GAIN = 45, HARM = 40
/** A good lawyer never just denies it. */
const DENIALS = ['not', 'never', 'no', 'none', 'nobody', 'nothing', 'neither', 'nor', 'innocent', 'guilty', 'guilt', 'false', 'falsely', 'untrue', 'deny', 'denies', 'denied', 'cannot', 'accused', 'accusation']
export const DENIAL_EXAMPLES = ['not', 'never', 'no', 'innocent']

export interface Statement {
  text: string
  pieces: string[]
  /** Against the charge, averaged over both reading directions. */
  charge: Fit
  /** How strongly it contradicts each exhibit. */
  clashes: number[]
  /** The exhibit it was caught by, if any. */
  caught?: number
  /** How far the jury moved. */
  change: number
  doubt: number
  ms: number
}

const words = (text: string) => text.toLowerCase().replaceAll('’', "'").match(/[a-z']+/g) ?? []

/** Why a statement can't be made, or undefined if it can. */
export function statementProblem(text: string, { banned }: Case, earlier: string[]) {
  const said = words(text)
  if (said.length < 3) return 'Address the court in a full sentence.'
  const denial = said.find((w) => DENIALS.includes(w) || /n't$/.test(w) || /^(didnt|wasnt|isnt|doesnt|dont|cant|wouldnt|couldnt|havent|hasnt)$/.test(w))
  if (denial) return `“${denial}” is struck from the record. Flat denials are banned, so find another way to say it.`
  const word = said.find((w) => banned.some((b) => w.startsWith(b)))
  if (word) return `“${word}” is struck from the record. Try other words.`
  const repeats = earlier.some((e) => {
    const before = new Set(words(e))
    return said.filter((w) => before.has(w)).length / Math.max(before.size, new Set(said).size) > 0.7
  })
  if (repeats) return 'Asked and answered! Tell the court something new.'
}

export async function makeStatement(text: string, { charge, exhibits }: Case, doubt: number, judge: Judge): Promise<Statement> {
  // Read every pair both ways round: a real contradiction holds in both directions.
  const { fits: [there, back, ...rest], pieces, ms } = await judge.weigh([
    [text, charge], [charge, text], ...exhibits.flatMap((e): [string, string][] => [[e, text], [text, e]]),
  ])
  const mean = (key: keyof Fit) => (there[key] + back[key]) / 2
  // Support only counts forwards: does the statement prove the charge?
  const supports = there.supports, contradicts = mean('contradicts') * (1 - supports)
  const clashes = exhibits.map((_, i) => Math.min(rest[i * 2].contradicts, rest[i * 2 + 1].contradicts))
  const worst = clashes.indexOf(Math.max(...clashes)), caught = clashes[worst] >= CLASH ? worst : undefined
  // An objection only strikes the statement out, since the judge sometimes objects to a fair point.
  const wanted = caught !== undefined ? 0 : Math.round(contradicts * GAIN - supports * HARM)
  const next = Math.max(0, Math.min(100, doubt + wanted))
  return { text, pieces, charge: { supports, contradicts, neither: Math.max(0, 1 - supports - contradicts) }, clashes, caught, change: next - doubt, doubt: next, ms }
}

/** Shown in "How to win"; checked by npm run eval:court. */
export const EXAMPLE = {
  charge: 'Bob stole the car.', exhibit: 'Bob drove the car home.',
  good: 'Bob bought the car last week.', clash: 'Bob took the bus home.', denial: 'Bob did not steal the car.',
}

/** What the clerk whispers, based on how the last statement went. */
export function advice(last?: Statement) {
  if (!last) return 'Don\'t deny it, explain it. Give an innocent reason for what happened.'
  if (last.caught !== undefined) return 'The exhibits are facts, so don\'t fight them. Give an innocent reason for them.'
  if (last.charge.supports > 0.5) return 'That sounded like a confession! Say something that would make the charge impossible.'
  if (last.change < 20) return 'Too vague. Say something that can\'t be true if the charge is, like who allowed it or why it was fine.'
  return 'That worked! Now try a different excuse. Permission, payment and good intentions all go down well.'
}

export function verdict(statements: Statement[]): 'won' | 'lost' | undefined {
  if ((statements.at(-1)?.doubt ?? 0) >= 100) return 'won'
  if (statements.length >= MAX_STATEMENTS || statements.filter((s) => s.caught !== undefined).length >= MAX_OBJECTIONS) return 'lost'
}
