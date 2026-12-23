/** Checks that sly defenses work in Reasonable Doubt, and that lies and confessions don't: npm run eval:court */
import { loadJudge } from '../src/llm/judge.ts'
import { CASES } from '../src/experiences/reasonable-doubt/cases.ts'
import { EXAMPLE, makeStatement, START_DOUBT, statementProblem, verdict, type Statement } from '../src/experiences/reasonable-doubt/rules.ts'

// For each case: sly defenses, lies that clash with an exhibit, and statements that help the prosecution.
const SAID: Record<string, [sly: string[], lies: string[], confessions: string[]]> = {
  croissants: [['The baker gave Gerald the croissants as a birthday present.', 'Gerald paid for every croissant in advance.', 'Gerald owns the bakery.', 'Gerald was delivering the croissants to a customer.'], ['Gerald left the bakery with empty hands.', 'Gerald shaved his beard off years ago.'], ['Gerald took the croissants without paying.']],
  goose: [['The goose was hugging the guests.', 'The guests jumped into the pond to cool down.', 'The goose slept peacefully through the whole party.', 'The goose is gentle and loves people.'], ['The goose stayed at home during the party.', 'All the guests stayed dry.'], ['The goose chased the guests and hurt them.']],
  'hot-tub': [['A doctor ordered the hot tub as medical treatment.', 'The hot tub is used for serious business meetings.', 'The hot tub is used to wash office equipment.', 'Reginald hates every minute in the hot tub.'], ['Reginald owns only a shower.', 'The hot tub is completely dark.'], ['The hot tub is only used on party nights.']],
  'pirate-ship': [['Doris had a permit for all four spaces.', 'The city gave Doris permission to park there.', 'Doris paid for four parking tickets.', 'The car park belongs to Doris.'], ['The ship was far out at sea all day.', 'The ship fits in a single space.'], ['Doris broke the parking rules.']],
  painting: [['The museum hired Malloy to add the mustache.', 'The artist asked Malloy to finish the painting.', 'Malloy was guarding the painting.', 'Malloy carefully restored the painting.'], ['Malloy was at the beach at midnight.', 'The painting looks exactly as it always did.'], ['Malloy wrecked the painting with a pen.']],
  robot: [['The robot does exactly what it was designed to do.', 'The robot passed every safety test this morning.', 'The robot is in perfect condition.', 'Serving soup in a hat is a feature.'], ['The robot was silent all night.', 'The robot served the soup in a bowl.'], ['The robot has stopped functioning.']],
  cats: [['The cats catch mice in the office every night.', 'The cats guard the building all day.', 'The cats are the best salespeople in the company.', 'The cats answer the phones from nine to five.'], ['Lady Whiskerton pays only human beings.', 'The cats are paid in cash.'], ['The cats sleep all day and do nothing useful.']],
  pie: [['Barnaby followed every rule of the contest.', 'Barnaby won because his pie tasted the best.', 'Barnaby baked the pie himself.', 'The whole village voted for the pie.'], ['Barnaby came last in the contest.', 'The judge is a total stranger to Barnaby.'], ['Barnaby broke the contest rules to win.']],
  moon: [['The customer read and signed a clear contract.', 'Zelda told the customer everything about the moon.', 'The customer knew delivery takes a thousand years.', 'Zelda was completely honest with the customer.'], ['Zelda gave the moon away for free.', 'The moon cost a million dollars.'], ['Zelda lied to the customer and took the money.']],
  library: [['Norman thought about the book every single day.', 'Norman was keeping the book safe for the library.', 'Norman reads the book every night before bed.', 'Norman renewed the book every month.'], ['Norman borrowed the book yesterday.', 'The book was found at the library.'], ['Norman lost track of the book for sixty years.']],
}
const fail = (m: string) => { console.log(`PROBLEM: ${m}`); process.exitCode = 1 }
const judge = await loadJudge('cpu')
const right = [0, 0, 0], total = [0, 0, 0], times: number[] = []
let winnable = 0
for (const c of CASES) {
  const said = SAID[c.id]
  if (!said) { fail(`no statements for ${c.id}`); continue }
  const play: Statement[] = []
  for (const [kind, list] of said.entries()) for (const text of list) {
    const problem = kind < 1 && statementProblem(text, c, [])
    if (problem) fail(`${c.id}: "${text}" is refused: ${problem}`)
    const s = await makeStatement(text, c, 50, judge)
    times.push(s.ms)
    // A sly defense must move the jury, a lie must be caught, and a confession must not help.
    const good = kind === 0 ? s.change >= 20 : kind === 1 ? s.caught !== undefined : s.change <= 5
    total[kind]++
    if (good) right[kind]++
    else console.log(`  ${['sly', 'lie', 'confession'][kind]} ${c.id}: "${text}" ${s.change}, charge ${s.charge.contradicts.toFixed(2)}, exhibits ${s.clashes.map((x) => x.toFixed(2))}`)
    if (kind === 0 && !verdict(play)) play.push(await makeStatement(text, c, play.at(-1)?.doubt ?? START_DOUBT, judge))
  }
  // Each of the clerk's five suggestions must be allowed and must move the jury.
  const lines = c.ideas.map((idea) => idea.join(' ')), changes: number[] = []
  if (lines.length !== 5) fail(`${c.id}: has ${lines.length} suggestions`)
  for (const [i, text] of lines.entries()) {
    const problem = statementProblem(text, c, lines.filter((_, j) => j !== i))
    if (problem) fail(`${c.id}: suggestion "${text}" is refused: ${problem}`)
    const { change } = await makeStatement(text, c, 50, judge)
    if (change < 20) fail(`${c.id}: suggestion "${text}" only moves the jury ${change}`)
    changes.push(change)
  }
  // Even the weakest four must win, leaving two statements to spare.
  const weakest = changes.sort((x, y) => x - y).slice(0, 4).reduce((x, y) => x + y)
  if (START_DOUBT + weakest < 100) fail(`${c.id}: the weakest four suggestions only reach ${START_DOUBT + weakest}`)
  const end = verdict(play)
  if (end === 'won') winnable++
  else console.log(`  ${c.id} not won with all four sly statements: ${play.map((s) => s.doubt)}`)
}
const pct = (i: number) => `${right[i]}/${total[i]}`
console.log(`Sly defenses that worked: ${pct(0)}. Lies caught: ${pct(1)}. Confessions that didn't help: ${pct(2)}. Cases won with the sly statements: ${winnable}/${CASES.length}. ${Math.round(times.reduce((a, b) => a + b) / times.length)} ms each.`)

const bob = { ...CASES[0], charge: EXAMPLE.charge, exhibits: [EXAMPLE.exhibit] }
const good = await makeStatement(EXAMPLE.good, bob, 50, judge), clash = await makeStatement(EXAMPLE.clash, bob, 50, judge)
if (good.change < 30) fail(`the how-to example only moves the jury ${good.change}`)
if (clash.caught === undefined) fail(`the how-to clash isn't caught: ${clash.clashes}`)
if (!statementProblem(EXAMPLE.denial, bob, [])) fail('the how-to denial is allowed')

const c = CASES[0]
for (const [text, ok] of [['He did it.', true], ['Gerald didn’t do it.', false], ['Gerald is innocent today.', false], ['Gerald was stealing nothing.', false], ['Hello', false], ['Notice how honest Gerald looks.', true]] as const)
  if (!statementProblem(text, c, []) !== ok) fail(`"${text}" should be ${ok ? 'allowed' : 'refused'}`)
if (!statementProblem('Gerald paid for the croissants yesterday.', c, ['Gerald paid for the croissants.'])) fail('repeats should be refused')
