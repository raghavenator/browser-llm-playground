/** Checks how well MiniLM + rules read real descriptions: npm run eval */
import { loadEmbedder } from '../src/llm/embedder.ts'
import { guessFlags } from '../src/experiences/flag-game/guess.ts'
import { EMPTY_DRAFT, read } from '../src/experiences/flag-game/read.ts'

// "|" separates messages sent one after another.
const CASES: [string, string][] = [
  ['Ireland', 'three bands standing upright, green, white, then orange'],
  ['Ireland', 'green white and orange vertical stripes'],
  ['France', 'Three vertical stripes. The left is blue, the middle is white and the right is red'],
  ['Italy', 'tall columns side by side: green, white, red'],
  ['Nigeria', 'two green stripes with a white one in the middle, vertical'],
  ['Nigeria', 'green on both sides and white in the center, upright bars'],
  ['Germany', 'black on top, red in the middle, gold at the bottom'],
  ['Germany', 'three layers like a cake: black, red, yellow'],
  ['Netherlands', 'red, white and blue from top to bottom'],
  ['Poland', 'white above red'],
  ['Indonesia', 'white below red'],
  ['Indonesia', 'the top half is red and the bottom half is white'],
  ['Ukraine', 'blue on top and yellow on the bottom'],
  ['Ukraine', 'the top is the color of the ocean and the bottom is the color of a lemon'],
  ['Latvia', 'dark red, white, dark red horizontal stripes'],
  ['Thailand', 'five horizontal stripes: red, white, blue, white, red'],
  ['Mauritius', 'four horizontal stripes, red blue yellow green'],
  ['Japan', 'a red circle on a white background'],
  ['Japan', 'all white with a big red dot in the middle'],
  ['Bangladesh', 'a green flag with a red sun'],
  ['Palau', 'light blue with a yellow full moon'],
  ['Vietnam', 'red background with a yellow star in the center'],
  ['China', 'red flag with five yellow stars in the top left corner'],
  ['China', 'red with one big yellow star and four small yellow stars in the corner'],
  ['Turkey', 'red with a white crescent moon and a white star'],
  ['Switzerland', 'a red flag with a white plus sign'],
  ['Switzerland', 'white cross in the middle of a red square'],
  ['Scotland', 'blue with a big white X going corner to corner'],
  ['Sweden', 'blue background, yellow cross'],
  ['Denmark', 'a white cross on a red background'],
  ['Norway', 'red with a blue cross that has a white outline'],
  ['Czechia', 'white on top, red on the bottom and a blue triangle on the left'],
  ['Palestine', 'black, white and green horizontal stripes with a red wedge on the left side'],
  ['Cuba', 'five blue and white stripes, with a red triangle and a white star inside it'],
  ['Chile', 'white over red with a blue square in the top left corner and a white star'],
  ['Ghana', 'red yellow and green stripes, black star in the middle'],
  ['Senegal', 'three vertical stripes green yellow red with a green star'],
  ['Laos', 'red blue red horizontal stripes with a white circle'],
  ['Estonia', 'horizontal stripes | blue, black, white'],
  ['France', 'blue white red | the stripes are vertical'],
  ['Germany', 'black red yellow stripes with a star | there is no star'],
  ['Somalia', 'a sky blue flag | it has a white star on it'],
  ['Bulgaria', 'white, blue, red horizontal stripes | the middle is green'],
]

// Written after the rules, in looser language, and not used for tuning them.
const FRESH: [string, string][] = [
  ['Italy', 'It looks like the pizza flag. green strip on the left, white one, then a red one on the right'],
  ['Belgium', 'its got 3 columns black yellow and red'],
  ['Peru', 'red on the outside, white in the middle, split vertically'],
  ['Austria', 'red stripe, white stripe, red stripe going sideways'],
  ['Russia', 'white at the top, then blue, then red at the bottom'],
  ['Japan', 'plain white with a red ball in it'],
  ['Palau', 'sky blue with a yellow circle slightly off center'],
  ['Morocco', 'its red and theres a green star outline in the middle'],
  ['Turkey', 'red, moon and star in white'],
  ['Scotland', 'a white diagonal cross over a blue background'],
  ['Finland', 'white flag, blue cross, the cross is shifted left'],
  ['Iceland', 'blue with a red cross bordered in white'],
  ['Sudan', 'red white black stripes and a green arrow shape pointing right from the left'],
  ['Bahamas', 'black triangle on the left, light blue, yellow and light blue stripes'],
  ['Cuba', 'blue and white stripes with a red triangle that has a star in it'],
  ['Colombia', 'thick yellow stripe on top then blue then red'],
  ['Cameroon', 'green red yellow vertical with a yellow star in the center'],
  ['Niger', 'orange, white, green with an orange dot in the middle'],
  ['Ukraine', 'half blue half yellow, blue is on top'],
  ['Hungary', 'horizontal lines: red then white then green'],
]

const embed = await loadEmbedder('cpu')
for (const [title, cases] of [['Written with the rules', CASES], ['Fresh phrasings', FRESH]] as const) {
let top1 = 0, top3 = 0
for (const [want, text] of cases) {
  let draft = EMPTY_DRAFT
  const steps = []
  for (const message of text.split('|')) {
    const r = await read(message, draft, embed)
    draft = r.draft
    steps.push(...r.steps)
  }
  const spec = steps.at(-1)!.spec
  const names = guessFlags(spec).slice(0, 3).map((g) => `${g.flag.name} ${Math.round(g.confidence * 100)}%`)
  const rank = names.findIndex((n) => n.startsWith(want))
  if (rank === 0) top1++
  if (rank >= 0) top3++
  if (rank !== 0 || process.argv.includes('-v')) {
    console.log(`${rank === 0 ? 'ok  ' : 'MISS'} ${want}: "${text}" -> ${names.join(', ')}`)
    for (const s of steps) console.log(`       ${s.phrase} | ${s.modelInput ?? '-'} | ${s.matches.slice(0, 2).map((m) => `${m.id} ${m.score.toFixed(2)}`).join(', ')} | ${s.effect}`)
  }
}
console.log(`\n${title}: first guess right: ${top1}/${cases.length}. In top three: ${top3}/${cases.length}.`)
}

const { FLAGS } = await import('../src/experiences/flag-game/flags.ts')
const { isSure } = await import('../src/experiences/flag-game/guess.ts')
const stuck = FLAGS.filter((f) => { const g = guessFlags(f); return g[0].flag !== f || !isSure(g) })
console.log(`\nFlags that a perfect description can't win: ${stuck.map((f) => f.name).join(', ') || 'none'}`)
