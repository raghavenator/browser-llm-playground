/** Checks that the guard knows every item, that every hint fools it, and that fooling it is neither trivial nor hopeless: npm run eval:smuggler */
import { loadDoodler } from '../src/llm/doodler.ts'
import { toPixels, type Point, type Stroke } from '../src/llm/pixels.ts'
import { ITEMS } from '../src/experiences/doodle-smuggler/items.ts'
import { check, extend, HEIGHT, INK, ITEMS_PER_TRIP, lengthOf, LINES, pack, payFor, WIDTH } from '../src/experiences/doodle-smuggler/rules.ts'

const fail = (m: string) => { console.log(`PROBLEM: ${m}`); process.exitCode = 1 }
let seed = 3
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647)
const doodler = await loadDoodler('cpu')
const see = (strokes: Stroke[]) => doodler.look(toPixels(strokes))

/** The same line as a person might trace it: shifted, resized and shaky. */
function traced(line: Stroke): Stroke {
  const dx = (random() - 0.5) * 16, dy = (random() - 0.5) * 16, size = 0.93 + random() * 0.14, [cx, cy] = line[0]
  return line.map(([x, y]) => [cx + (x - cx) * size + dx + (random() - 0.5) * 4, cy + (y - cy) * size + dy + (random() - 0.5) * 4])
}
/** A line drawn without thinking. */
function scribble(): Stroke {
  let line: Stroke = [[random() * WIDTH, random() * HEIGHT]], angle = random() * 6.3
  const bend = (random() - 0.5) * 0.7, steps = 6 + random() * 20
  for (let i = 0; i < steps; i++) {
    angle += bend
    const [x, y] = line.at(-1)!
    line = extend(line, [Math.min(WIDTH, Math.max(0, x + 18 * Math.cos(angle))), Math.min(HEIGHT, Math.max(0, y + 18 * Math.sin(angle)))] as Point)
  }
  return line
}
const TRACES = 20, SCRIBBLES = 40
let lucky = 0, hinted = 0
for (const item of ITEMS) {
  const plain = await see(item.doodle)
  if (plain.top[0].name !== item.name || plain.top[0].chance < 0.7) fail(`the guard sees ${item.name} as ${plain.top[0].name} ${plain.top[0].chance.toFixed(2)}`)
  if (lengthOf(item.hint.line) > INK) fail(`${item.name}'s hint needs too much ink`)
  const exact = check(await see([...item.doodle, item.hint.line]), item)
  if (exact.ruling !== 'cleared' || exact.name !== item.hint.looksLike) fail(`${item.name}'s hint looks like ${exact.name} ${exact.chance.toFixed(2)}`)
  let worked = 0, passed = 0
  for (let i = 0; i < TRACES; i++) if (check(await see([...item.doodle, traced(item.hint.line)]), item).ruling === 'cleared') worked++
  if (worked / TRACES < 0.7) fail(`tracing ${item.name}'s hint only works ${worked} of ${TRACES} times`)
  for (let i = 0; i < SCRIBBLES; i++) {
    const strokes = [...item.doodle]
    for (let n = 0; n < LINES; n++) { strokes.push(scribble()); if (check(await see(strokes), item).ruling === 'cleared') { passed++; break } }
  }
  hinted += worked; lucky += passed
  console.log(`${item.name.padEnd(14)} known ${plain.top[0].chance.toFixed(2)}, hint ${item.hint.looksLike} ${exact.chance.toFixed(2)} (${worked}/${TRACES} traced), random scribbles pass ${Math.round((passed / SCRIBBLES) * 100)}%`)
}
const luck = lucky / (ITEMS.length * SCRIBBLES)
console.log(`Traced hints that work: ${Math.round((hinted / (ITEMS.length * TRACES)) * 100)}%. Random scribbles that work: ${Math.round(luck * 100)}%.`)
if (luck > 0.6) fail('scribbling is too easy')

const trip = pack()
if (new Set([...trip, ...pack(trip)]).size !== ITEMS_PER_TRIP * 2) fail('items repeat between trips')
if ([payFor(1, false), payFor(3, false), payFor(1, true)].join() !== '300,100,100') fail('pay')
if (lengthOf(extend([[0, 0]], [900, 0])) !== INK) fail('ink never runs out')
