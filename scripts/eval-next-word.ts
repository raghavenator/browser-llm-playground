/** Plays Next Word on its own and reports what the rounds look like: npm run eval:next */
import { spawn } from 'node:child_process'
import { TEMPERATURES, type Temperature } from '../src/llm/temperature.ts'
import { loadWriter } from '../src/llm/writer.ts'
import { guessProblem, OPENINGS, ROUNDS, scoreRound } from '../src/experiences/next-word/rules.ts'

// Without a setting, run all three side by side.
const temperature = process.argv[2] as Temperature | undefined
if (!temperature) {
  const codes = await Promise.all(Object.keys(TEMPERATURES).map((t) => new Promise<number>((done) => {
    let out = ''
    const child = spawn(process.execPath, [import.meta.filename, t])
    child.stdout.on('data', (d) => { out += d })
    child.stderr.on('data', (d) => { out += d })
    child.on('close', (code) => { console.log(out); done(code ?? 1) })
  })))
  process.exit(Math.max(...codes))
}

let seed = 11
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647)
const writer = await loadWriter('cpu', undefined, random)
const fail = (m: string) => { console.log(`PROBLEM: ${m}`); process.exitCode = 1 }

{
  const gaps: number[] = [], tops: number[] = [], waits: number[] = [], answers: number[] = []
  const ODD = ['xylophone', 'pizza', 'play', 'lily']
  let matched = 0, rounds = 0
  for (const [n, opening] of OPENINGS.entries()) {
    let ids = await writer.start(opening), story = opening
    for (let r = 0; r < ROUNDS; r++) {
      let t = performance.now()
      const { written, question } = await writer.write(ids, temperature)
      waits.push(performance.now() - t)
      story += written.map((w) => w.text).join('')
      if (r && /^[a-z'’-]/i.test(written[0].text)) fail(`the player's word was changed by "${written[0].text}"`)
      const [best] = question.options
      if (question.options.length < 10) fail(`only ${question.options.length} options`)
      const sum = question.options.reduce((s, o) => s + o.odds.Medium, 0)
      if (sum > 1.001) fail(`odds add up to ${sum}`)
      t = performance.now()
      const odd = r % 2 ? ODD[(n + r) % ODD.length] : undefined // half favorites, half unexpected words
      const answer = await writer.answer(question.ids, odd ?? best.word, temperature)
      answers.push(performance.now() - t)
      const round = scoreRound(question, answer, temperature)
      if (!odd && (round.rank !== 1 || round.points !== 3)) fail(`the favorite "${best.word}" was ranked ${round.rank}`)
      if (!odd && Math.abs(answer.guess.odds.Medium - best.odds.Medium) > 0.02) fail(`"${best.word}": ${best.odds.Medium} as an option, ${answer.guess.odds.Medium} as a guess`)
      if (answer.picked.word.toLowerCase() === best.word.toLowerCase()) matched++
      story += ` [${answer.guess.word}]`
      gaps.push(written.length); tops.push(best.odds.Medium); rounds++
      if (n === 0 && r < 3) console.log(`  ${question.options.slice(0, 6).map((o) => `${o.word} ${(o.odds.Medium * 100).toFixed(0)}%`).join(', ')}`)
      ids = answer.ids
    }
    if (ids.length > 256) fail(`story too long: ${ids.length} pieces`)
    if (n < 3) console.log(`\n${story}\n`)
  }
  const mean = (v: number[]) => v.reduce((a, b) => a + b) / v.length
  console.log(`== ${temperature}: ${mean(gaps).toFixed(1)} words between questions (max ${Math.max(...gaps)}), favorite ${(mean(tops) * 100).toFixed(0)}% on average, AI picked its favorite ${Math.round((matched / rounds) * 100)}%, write ${mean(waits).toFixed(0)} ms (max ${Math.max(...waits).toFixed(0)}), answer ${mean(answers).toFixed(0)} ms\n`)
}

const ids = await writer.start('Tom was very hungry, so he ate an')
for (const g of ['apple', 'Apple', 'orange', 'app', 'xylophone', "didn't"]) {
  const { guess } = await writer.answer(ids, g, 'Medium')
  console.log(`${g} → ${guess.word} ${(guess.odds.Medium * 100).toFixed(3)}%`)
}
for (const [g, ok] of [['cat', true], ["didn't", true], ['two words', false], ['42', false], ['', false]] as const) if (!guessProblem(g) !== ok) fail(`guess "${g}"`)
