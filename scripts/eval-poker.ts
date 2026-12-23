/** Checks that every bluff in Poker Face can be pulled off, and that showing the real mood gets caught: npm run eval:poker */
import { loadFeeler } from '../src/llm/feeler.ts'
import { HANDS } from '../src/experiences/poker-face/hands.ts'
import { deal, HANDS_PER_GAME, join, messageProblem, MOOD_LIST, MOODS, readMessage } from '../src/experiences/poker-face/rules.ts'

const fail = (m: string) => { console.log(`PROBLEM: ${m}`); process.exitCode = 1 }
const feeler = await loadFeeler('cpu')
let bluffs = 0, caught = 0, honest = 0
const times: number[] = []
for (const hand of HANDS) {
  const lines = [hand.example, ...MOODS[hand.fake].starters.map(([o, e]) => join(o, e(hand.thing)))]
  for (const text of lines) {
    const problem = messageProblem(text, hand)
    if (problem) fail(`${hand.id}: "${text}" is refused: ${problem}`)
    const read = await readMessage(text, hand, feeler)
    times.push(read.ms)
    if (read.outcome === 'fooled') bluffs++
    else fail(`${hand.id}: "${text}" doesn't pass for ${hand.fake}: ${read.top} ${read.moods[read.top].toFixed(2)}, ${hand.fake} ${read.moods[hand.fake].toFixed(2)}`)
  }
  for (const [o, e] of MOODS[hand.feel].starters) {
    honest++
    if ((await readMessage(join(o, e(hand.thing)), hand, feeler)).outcome === 'caught') caught++
  }
  const plain = await readMessage(`The ${hand.thing} is on the table.`, hand, feeler)
  if (plain.outcome !== 'flat') console.log(`  "${plain.text}" reads as ${plain.top} ${plain.moods[plain.top].toFixed(2)}`)
}
console.log(`Bluffs that worked: ${bluffs}/${HANDS.length * 4}. Honest messages caught: ${caught}/${honest}. ${Math.round(times.reduce((a, b) => a + b) / times.length)} ms each.`)

const sweater = HANDS[0]
for (const [text, ok] of [['What a sweater, wow.', true], ['I love this sweater', false], ['The sweater is 😍 to me', false], ['What a nice day today', false], ['Nice sweater', false], ['Two sweaters are better than one', true], ['Who made this terrific sweater?', true], ['This sweater makes me mad', false]] as const)
  if (!messageProblem(text, sweater) !== ok) fail(`"${text}" should be ${ok ? 'allowed' : 'refused'}`)
const first = deal()
if (new Set([...first, ...deal(first)]).size !== HANDS_PER_GAME * 2) fail('hands repeat between games')
const asked = new Map(MOOD_LIST.map((m) => [m, 0]))
for (let i = 0, game = first; i < 2000; i++) {
  game = deal(game)
  if (new Set(game.map((h) => h.fake)).size !== HANDS_PER_GAME) { fail('a game asks for the same mood twice'); break }
  game.forEach((h) => asked.set(h.fake, asked.get(h.fake)! + 1))
}
console.log(`Moods asked for: ${[...asked].map(([m, n]) => `${m} ${Math.round(n / 100)}%`).join(', ')}`)
if (HANDS.some((h) => h.feel === h.fake)) fail('a hand fakes the real mood')
