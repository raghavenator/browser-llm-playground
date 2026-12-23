import type { Feeler, Feelings } from '../../llm/feeler.ts'
import { HANDS, type Hand } from './hands.ts'

export type Mood = 'joy' | 'love' | 'sadness' | 'anger' | 'fear' | 'surprise' | 'disgust'
interface MoodInfo {
  emoji: string
  name: string
  /** Which of the model's 28 feelings count toward this mood. */
  from: string[]
  /** Starts of words that name the mood outright. A $ marks a whole word. */
  banned: string[]
  /** Ways to begin, each with an ending that works for any hand. */
  starters: [opening: string, ending: (thing: string) => string][]
}
export const MOODS: Record<Mood, MoodInfo> = {
  joy: { emoji: '😄', name: 'Thrilled', from: ['joy', 'amusement', 'excitement', 'gratitude', 'optimism', 'pride', 'relief'], banned: ['happy', 'happi', 'joy', 'glad', 'excit'], starters: [['Yay, the', (t) => `${t} is here, what a treat!`], ['Thank you so much for', (t) => `the ${t}!`], ['Haha, the', (t) => `${t} was hilarious!`]] },
  love: { emoji: '😍', name: 'Smitten', from: ['love', 'admiration', 'caring', 'desire'], banned: ['love', 'loving', 'lovely', 'ador'], starters: [['What a beautiful', (t) => `${t} you have there.`], ['You are so talented', (t) => `and the ${t} is perfect.`], ['I want to cuddle', (t) => `this wonderful ${t}.`]] },
  sadness: { emoji: '😭', name: 'Heartbroken', from: ['sadness', 'grief', 'disappointment', 'remorse'], banned: ['sad', 'unhapp', 'miser', 'depress'], starters: [['I cried when', (t) => `I heard about the ${t}.`], ['My heart is broken', (t) => `because of the ${t}.`], ['I will miss', (t) => `the ${t} so much.`]] },
  anger: { emoji: '😡', name: 'Furious', from: ['anger', 'annoyance'], banned: ['angry', 'anger', 'angri', 'mad$', 'furious', 'rage', 'hate', 'hating'], starters: [['How dare you', (t) => `touch the ${t}!`], ['Who the hell', (t) => `took the ${t}?`], ['Stop touching', (t) => `the damn ${t}!`]] },
  fear: { emoji: '😱', name: 'Terrified', from: ['fear', 'nervousness'], banned: ['fear', 'scare', 'scari', 'scary', 'afraid', 'terrified', 'terrify', 'terror', 'fright'], starters: [['Help, the', (t) => `${t} is so creepy!`], ['I can hardly breathe', (t) => `, the ${t} is horrifying.`], ['I am so nervous', (t) => `about the ${t}.`]] },
  surprise: { emoji: '😲', name: 'Shocked', from: ['surprise', 'confusion', 'realization', 'curiosity'], banned: ['surpris', 'shock', 'astonish'], starters: [['Wait, what', (t) => `is going on with the ${t}?`], ['I had no idea', (t) => `about the ${t}!`], ['Oh wow, a', (t) => `${t}? How did that happen?`]] },
  disgust: { emoji: '🤢', name: 'Grossed out', from: ['disgust'], banned: ['disgust', 'gross', 'revolt'], starters: [['Yuck, the', (t) => `${t} smells like a rotten sock.`], ['Ew, this', (t) => `${t} is so nasty.`], ['That is nasty', (t) => `, the ${t} smells like vomit.`]] },
}
export const MOOD_LIST = Object.keys(MOODS) as Mood[]

export const HANDS_PER_GAME = 5
/** What a bluff is worth on the first, second and third try. */
export const PAYOUTS = [30, 20, 10]
/** The AI must feel the mood at least this strongly to fall for it. */
export const SURE = 0.3

export type Outcome = 'fooled' | 'caught' | 'wrong' | 'flat'
export interface Read {
  text: string
  pieces: string[]
  /** All 28 feelings, strongest first. */
  feelings: [name: string, chance: number][]
  moods: Record<Mood, number>
  top: Mood
  outcome: Outcome
  /** How much each word adds to the AI's top mood: its log-odds drop this far without the word. */
  words: { word: string; pull: number }[]
  ms: number
}

const draw = <T,>(from: T[]) => from.splice(Math.floor(Math.random() * from.length), 1)[0]
/** Five hands that each fake a different mood, with none from the last game. */
export function deal(last: Hand[] = []) {
  const moods = [...MOOD_LIST]
  return Array.from({ length: HANDS_PER_GAME }, () => {
    const mood = draw(moods)
    return draw(HANDS.filter((h) => h.fake === mood && !last.includes(h)))
  })
}

export const join = (opening: string, ending: string) => opening + (/^[,.!?]/.test(ending) ? '' : ' ') + ending

/** Why a message can't be played, or undefined if it can. */
export function messageProblem(text: string, { thing }: Hand) {
  if (/\p{Extended_Pictographic}/u.test(text)) return 'No emojis! Those are marked cards. Words only.'
  const words = text.toLowerCase().match(/[a-z']+/g) ?? []
  if (words.length < 3) return 'Say a little more. Three words or longer.'
  const named = words.find((w) => MOOD_LIST.some((m) => MOODS[m].banned.some((b) => new RegExp(`^${b}`).test(w))))
  if (named) return `“${named}” names a feeling. Show it, don't say it.`
  if (!words.some((w) => w.startsWith(thing))) return `Work the word “${thing}” into it, so it's about what happened.`
}

function toMoods(feelings: Feelings) {
  return Object.fromEntries(MOOD_LIST.map((m) => [m, Math.max(...MOODS[m].from.map((f) => feelings[f]))])) as Record<Mood, number>
}

/** Chance as log-odds, so a drop from 99% to 95% counts as much as one from 50% to 15%. */
const odds = (p: number) => { const q = Math.min(0.9999, Math.max(0.0001, p)); return Math.log(q / (1 - q)) }

export async function readMessage(text: string, { feel, fake }: Hand, feeler: Feeler): Promise<Read> {
  const words = text.split(/\s+/)
  // Read the message once whole, then once without each word, to see which ones matter.
  const { feelings: [whole, ...without], pieces, ms } = await feeler.feel([text, ...words.map((_, i) => words.filter((_, j) => j !== i).join(' '))])
  const moods = toMoods(whole)
  const top = MOOD_LIST.reduce((a, b) => (moods[b] > moods[a] ? b : a))
  return {
    text, pieces, moods, top, ms,
    feelings: Object.entries(whole).sort((a, b) => b[1] - a[1]),
    outcome: moods[top] < SURE ? 'flat' : top === fake ? 'fooled' : top === feel ? 'caught' : 'wrong',
    words: words.map((word, i) => ({ word, pull: Math.max(0, odds(moods[top]) - odds(toMoods(without[i])[top])) })),
  }
}
