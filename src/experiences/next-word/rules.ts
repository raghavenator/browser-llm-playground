import type { Temperature } from '../../llm/temperature.ts'
import type { Answer, Option, Question } from '../../llm/writer.ts'

export const ROUNDS = 8
export const MAX_POINTS = 3
export const OPENINGS = [
  'Once upon a time, a little dragon found a red box.',
  'One day, Lily and her dog went to the beach.',
  'Once upon a time, there was a robot who lived in a garden.',
  'Tom had a secret. Under his bed, there was a tiny door.',
  'One night, the moon came down to play with a cat.',
  'Once upon a time, a bear wanted to bake a cake.',
  'Sara saw a big ship on the hill behind her house.',
  'One rainy day, a frog knocked on the door.',
]

export interface Round {
  question: Question
  /** The question's options, with the guess and the AI's pick added if they were missing. */
  options: Option[]
  guess: Option
  picked: Option
  /** 1 is the AI's favorite. */
  rank: number
  points: number
  temperature: Temperature
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
export const isSame = (a: Option, b: Option) => same(a.word, b.word)

export function guessProblem(guess: string) {
  const g = guess.trim()
  if (/\s/.test(g)) return 'Guess one word at a time.'
  if (!/^[a-z]+(['-][a-z]+)*$/i.test(g)) return 'Use letters only.'
}

export function scoreRound(question: Question, { guess, picked }: Answer, temperature: Temperature): Round {
  const options = [...question.options]
  for (const o of [guess, picked]) if (!options.some((x) => isSame(x, o))) options.push(o)
  options.sort((a, b) => b.odds.Medium - a.odds.Medium)
  const rank = options.findIndex((o) => isSame(o, guess)) + 1
  // Only the top ten are known in order; below that a guess scores nothing.
  const points = rank === 1 ? 3 : rank <= 3 ? 2 : rank <= question.options.length ? 1 : 0
  return { question, options, guess, picked, rank, points, temperature }
}
