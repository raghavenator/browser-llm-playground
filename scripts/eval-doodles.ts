/** Checks every word against real people's doodles from Google's Quick, Draw! collection: npm run eval:doodles */
import { loadDoodler } from '../src/llm/doodler.ts'
import { toPixels, type Stroke } from '../src/llm/pixels.ts'
import { isRight, pickWords, ROUNDS, starsFor, WORDS } from '../src/experiences/doodle-duel/rules.ts'

const EACH = 15
const fail = (m: string) => { console.log(`PROBLEM: ${m}`); process.exitCode = 1 }
const words = pickWords()
if (new Set(words).size !== ROUNDS || pickWords(words).some((w) => words.includes(w))) fail('words repeat')
if ([0, 6, 6.1, 12, 15, 24, 25, 30, 30.2].map(starsFor).join() !== '5,5,4,4,3,2,1,1,1') fail('stars')
if (toPixels([]).some(Boolean) || !toPixels([[[5, 5]]]).some(Boolean)) fail('an empty doodle should be blank and a dot should show')

const fetchDoodles = async (word: string): Promise<Stroke[][]> => {
  const res = await fetch(`https://storage.googleapis.com/quickdraw_dataset/full/simplified/${encodeURIComponent(word)}.ndjson`, { headers: { Range: 'bytes=0-29999' } })
  if (!res.ok) throw new Error(`${word}: ${res.status}`)
  return (await res.text()).split('\n').slice(0, -1).slice(0, EACH)
    .map((line) => JSON.parse(line).drawing.map(([xs, ys]: number[][]) => xs.map((x, i) => [x, ys[i]])))
}
const doodler = await loadDoodler('cpu')
const queue = [...WORDS], scores: [string, number][] = []
let won = 0, total = 0
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let word = queue.pop(); word; word = queue.pop()) {
    let hits = 0
    const doodles = await fetchDoodles(word)
    for (const doodle of doodles) {
      // As in the game: look after every line.
      for (let n = 1; n <= doodle.length; n++) if (isRight(await doodler.look(toPixels(doodle.slice(0, n))), word)) { hits++; break }
    }
    won += hits
    total += doodles.length
    scores.push([word, hits / doodles.length])
  }
}))
const hard = scores.filter(([, s]) => s < 0.7).sort((a, b) => a[1] - b[1])
console.log(`${WORDS.length} words, ${total} real doodles: the AI got ${Math.round((won / total) * 100)}%.`)
console.log(`Hardest: ${hard.map(([w, s]) => `${w} ${Math.round(s * 100)}%`).join(', ') || 'none below 70%'}`)
if (won / total < 0.8) fail('too many doodles missed')
