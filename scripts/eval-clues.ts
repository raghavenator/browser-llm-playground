/** Checks how often MiniLM picks the words a clue was meant for: npm run eval:clues */
import { loadEmbedder } from '../src/llm/embedder.ts'
import { clueProblem, newBoard, takeTurn, WORDS, type Card } from '../src/experiences/clue-master/rules.ts'

const CASES: [string, string[]][] = [
  ['royalty', ['king', 'queen', 'crown']], ['breakfast', ['toast', 'egg', 'coffee']], ['weather', ['storm', 'rain', 'cloud']],
  ['music', ['piano', 'violin', 'drum']], ['space', ['rocket', 'planet', 'moon']], ['cutlery', ['fork', 'spoon', 'knife']],
  ['magic', ['wizard', 'witch']], ['africa', ['giraffe', 'zebra', 'elephant']], ['sailing', ['ship', 'anchor']], ['bedroom', ['pillow', 'blanket', 'bed']],
  ['health', ['doctor', 'nurse', 'medicine']], ['footwear', ['shoe', 'boot', 'sock']], ['fruit', ['banana', 'grape', 'lemon']],
  ['halloween', ['ghost', 'vampire', 'witch']], ['reading', ['book', 'library']], ['ocean', ['whale', 'shark', 'dolphin']],
  ['aviation', ['pilot', 'helicopter']], ['camping', ['tent', 'forest']], ['bathroom', ['shower', 'soap', 'towel']], ['winter', ['snow', 'ice']],
  ['jewelry', ['diamond', 'ring', 'gold']], ['italian', ['pizza', 'wine']], ['bees', ['honey']], ['time', ['clock', 'watch']],
  ['disaster', ['volcano', 'tornado']], ['travel', ['suitcase', 'hotel']], ['arctic', ['penguin', 'ice']], ['crime', ['prison', 'police']],
]
let seed = 7
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647)
const embed = await loadEmbedder('cpu')
const BOARDS = 5
let first = 0, right = 0, wanted = 0, perfect = 0
for (const [clue, meant] of CASES) {
  for (const w of meant) if (!WORDS.includes(w)) throw new Error(`${w} is not in the word list`)
  const wrong = new Map<string, number>()
  for (let b = 0; b < BOARDS; b++) {
    const others = newBoard(random).map((c) => c.word).filter((w) => !meant.includes(w)).slice(0, 16 - meant.length)
    const board: Card[] = [...meant, ...others].map((word) => ({ word, revealed: false, role: meant.includes(word) ? 'yours' : 'neutral' }))
    const { ranking } = await takeTurn(clue, meant, board, embed)
    const top = ranking.slice(0, meant.length).map((r) => r.word)
    const hits = top.filter((w) => meant.includes(w)).length
    if (meant.includes(top[0])) first++
    if (hits === meant.length) perfect++
    right += hits
    wanted += meant.length
    top.filter((w) => !meant.includes(w)).forEach((w) => wrong.set(w, (wrong.get(w) ?? 0) + 1))
  }
  if (wrong.size) console.log(`${clue} [${meant}] also picked: ${[...wrong].map(([w, n]) => `${w} x${n}`).join(', ')}`)
}
const total = CASES.length * BOARDS, pct = (n: number, d: number) => `${Math.round((n / d) * 100)}%`
console.log(`\nFirst pick right: ${pct(first, total)}. All picks right: ${pct(right, wanted)}. Perfect turns: ${pct(perfect, total)}. (${total} turns)`)

const cards = (...words: string[]) => words.map((word): Card => ({ word, revealed: false, role: 'yours' }))
const rules: [string, string, boolean][] = [['two words', 'king', false], ['kings', 'king', false], ['cats', 'cat', false], ['cat', 'cat', false], ['education', 'cat', true], ['sun', 'sunny', true], ['heart', 'ear', true], ['rainy', 'rain', false], ['bee', 'beer', true], ['', 'cat', false]]
for (const [clue, word, ok] of rules) if (!clueProblem(clue, cards(word), []) !== ok) console.log(`RULE BROKEN: "${clue}" with "${word}" should be ${ok ? 'allowed' : 'refused'}`)
