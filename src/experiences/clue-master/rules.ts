import type { Embed } from '../../llm/embedder.ts'
import { similarity } from '../../llm/similarity.ts'

export type Role = 'yours' | 'neutral' | 'trap'
export interface Card { word: string; role: Role; revealed: boolean }
export interface Ranked { word: string; score: number }
export interface Turn {
  clue: string
  /** The words the player meant. The AI is only told how many there are. */
  meant: string[]
  tokens: string[]
  vector: number[]
  ranking: Ranked[]
  picks: { word: string; score: number; role: Role }[]
  /** The AI had guesses left, but nothing seemed close enough. */
  stoppedEarly: boolean
  ms: number
}

export const YOURS = 7, NEUTRAL = 8, MAX_CLUES = 5
/** After its first pick, the AI won't choose a word less similar than this. */
export const UNSURE = 0.2

export const WORDS = `apple anchor arrow baby bakery balloon banana bank beach bear bed bee bell bicycle bird blanket boat book boot bottle
bread bridge brush butter button cake camel camera candle candy car carpet castle cat chair cheese chef church circus clock cloud coat coffee coin
compass computer cow crown desert diamond doctor dog doll dolphin dragon dream drum duck eagle ear egg elephant engine farm feather fire fish flower
forest fork fox frog garden ghost giraffe glass glove goat gold grape guitar hammer hat heart helicopter honey horse hospital hotel ice island jacket
jungle key king kitchen kite knife ladder lake lamp lemon letter library lightning lion lock magnet map mask medicine milk mirror monkey moon mountain
mouse museum nail needle nest newspaper night nurse ocean onion orchestra oven owl paint panda paper parachute pencil penguin piano picnic pig pillow
pilot pirate pizza planet police potato prince prison puppet queen rabbit radio rain rainbow ring river robot rocket roof rose sail salt sandwich school
scissors shark sheep ship shoe shower snake snow soap soccer sock soldier soup spider spoon star storm sugar suitcase sun sword table teacher telephone
telescope tent theater tiger toast tooth tornado towel tower train treasure tree trophy truck turtle umbrella vampire violin volcano waiter wallet watch
waterfall whale wheel window wine witch wizard wolf zebra`.split(/\s+/)

export function newBoard(random: () => number = Math.random): Card[] {
  const shuffle = <T,>(list: T[]) => {
    const a = [...list]
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  const words = shuffle(WORDS).slice(0, YOURS + NEUTRAL + 1)
  return shuffle(words.map((word, i): Card => ({ word, revealed: false, role: i < YOURS ? 'yours' : i < YOURS + NEUTRAL ? 'neutral' : 'trap' })))
}

/** Returns what's wrong with a clue, or undefined if it's allowed. */
export function clueProblem(clue: string, board: Card[], used: string[]) {
  const c = clue.trim().toLowerCase()
  if (!/^[a-z]+(?:['-][a-z]+)*$/.test(c)) return 'Use one word, with letters only.'
  if (used.includes(c)) return "You've already used that clue."
  const same = board.find(({ word }) => !(word.length > 3 || c.length > 3) ? c === word
    : c === word || (word.length > 3 && c.includes(word)) || (c.length > 3 && word.includes(c)) || c === `${word}s`)
  if (same) return `That's too close to “${same.word}”, which is on the board.`
}

export async function takeTurn(clue: string, meant: string[], board: Card[], embed: Embed): Promise<Turn> {
  const c = clue.trim().toLowerCase()
  const open = board.filter((card) => !card.revealed)
  const { vectors, tokens, ms } = await embed([c, ...open.map((card) => card.word)])
  const ranking = open.map((card, i) => ({ word: card.word, score: similarity(vectors[0], vectors[i + 1]) })).sort((a, b) => b.score - a.score)
  const picks: Turn['picks'] = []
  let stoppedEarly = false
  for (const { word, score } of ranking.slice(0, meant.length)) {
    if (picks.length && score < UNSURE) { stoppedEarly = true; break }
    const { role } = open.find((card) => card.word === word)!
    picks.push({ word, score, role })
    if (role !== 'yours') break
  }
  return { clue: c, meant, tokens: tokens[0], vector: vectors[0], ranking, picks, stoppedEarly, ms }
}
