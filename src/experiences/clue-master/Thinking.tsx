import { Demo, fromLetters, Scene } from '../../shared/Demo.tsx'
import { VectorStrip } from '../../shared/VectorStrip.tsx'
import { UNSURE, type Turn } from './rules.ts'

/** Stages before the first pick: word pieces, numbers, ranking. */
export const PICKS_FROM = 3
export const lastStage = (t: Turn) => PICKS_FROM + t.picks.length

const quote = (w: string) => `“${w}”`

/** Explains a wrong pick using the scores the choice was based on. */
function explain(turn: Turn) {
  const last = turn.picks.at(-1)!
  if (last.role === 'yours') return turn.stoppedEarly
    ? `It stopped early: nothing else scored above ${UNSURE.toFixed(2)}, so another guess would have been random.`
    : 'Every pick was one of yours.'
  const missed = turn.ranking.find((r) => turn.meant.includes(r.word) && !turn.picks.some((p) => p.word === r.word))
  return `To MiniLM, ${quote(turn.clue)} is closer to ${quote(last.word)} (${last.score.toFixed(2)})${missed ? ` than to ${quote(missed.word)} (${missed.score.toFixed(2)})` : ' than you might expect'}.`
}

const OCEAN = fromLetters('LPMLKLWHRILAMQPPJDFMMYHJGTPUKDLUPJONGIKQFGRTLJSMPLNGFJGMGLRKYNLQUNJXLHMOPPNFMKRKKADRPISJJSCARPASKFHYOSENXGNXMODKGOOSQKIPMLLTEFPMXCRLOOJLDPDTEKWLLNENJRKIMFMHRSOMMMRINIJHHPJOSLVTTPLJJOOKUOFQLXQLTTRLLHELYPNJSKIQKTLPJSLEUSAGYCGMHGHSQJLVHQAKYMLMPNQNLCSMFSQNIIJYPICVJIJKMBTTLQPVMKFKQOOQDPLNPOIPMQMWGPKJEOMGALGRJRKRQLQHOKLRAGIMXNTKMPTXROLMOMLGRJKPMQLLNKNTNNSIGNIJLNGIJVPPRSPNHIEOSQUSENAYNLPS')
/** Words around the clue "ocean": how close MiniLM says they are, and the direction to draw them in. */
const NEARBY: [string, number, number][] = [['🦈', 0.55, -35], ['🐋', 0.53, 145], ['🍕', 0.36, 190], ['👑', 0.34, 12], ['🎹', 0.33, 160]]
const around = (score: number, turn: number) => {
  const far = 40 + (0.55 - score) * 390, a = (turn * Math.PI) / 180
  return [150 + far * Math.cos(a), 68 + far * Math.sin(a)]
}
const Example = () => (
  <Demo>
    <Scene n={0} caption="You give a clue."><span className="say">ocean</span></Scene>
    <Scene n={1} caption="MiniLM turns its meaning into 384 numbers."><VectorStrip vector={OCEAN} /></Scene>
    <Scene n={2} caption="Words with similar numbers sit closer to your clue.">
      <svg className="orbit" viewBox="0 0 300 136" role="img" aria-label="Shark and whale are close to ocean. Pizza, crown and piano are far away.">
        <circle cx="150" cy="68" r="62" />
        {NEARBY.map(([emoji, score, turn]) => { const [x, y] = around(score, turn); return <g key={emoji}><line x1="150" y1="68" x2={x} y2={y} /><text x={x} y={y}>{emoji}</text></g> })}
        <text x="150" y="68" className="clue">🌊</text>
      </svg>
    </Scene>
    <Scene n={3} caption="It picks the closest, without knowing which are yours."><div className="picked"><span>🦈</span><span>🐋</span></div></Scene>
  </Demo>
)

export function Thinking({ turn, stage }: { turn?: Turn; stage: number }) {
  if (!turn) return <Example />
  const picked = turn.picks.slice(0, Math.max(0, stage - PICKS_FROM)).map((p) => p.word)
  const shown = turn.ranking.slice(0, 8)
  const done = stage >= lastStage(turn)
  return (
    <>
      <section>
        <h3>1. Split {quote(turn.clue)} into word pieces <small>MiniLM</small></h3>
        <p className="tokens">{turn.tokens.map((t, i) => <code key={i}>{t}</code>)}</p>
      </section>
      {stage >= 1 && <section>
        <h3>2. Turn meaning into 384 numbers <small>MiniLM</small></h3>
        <VectorStrip vector={turn.vector} />
        <p className="note">Each square is one number: blue is positive, orange is negative. Reading the clue and {turn.ranking.length} words took {Math.max(1, Math.round(turn.ms))} ms.</p>
      </section>}
      {stage >= 2 && <section>
        <h3>3. Rank the board by closeness <small>MiniLM</small></h3>
        <ul className="bars compact">
          {shown.map((r) => (
            <li key={r.word} className={picked.includes(r.word) ? 'pick' : ''}>
              <span>{r.word}{picked.includes(r.word) && <small>pick {picked.indexOf(r.word) + 1}</small>}</span>
              <div className="bar"><b style={{ width: `${Math.max(0, r.score) * 100}%` }} /><em style={{ left: `${UNSURE * 100}%` }} /></div>
              <data value={r.score}>{r.score.toFixed(2)}</data>
            </li>
          ))}
        </ul>
        <p className="note">1.00 means the same meaning. After its first pick, the AI won't choose a word below the line.</p>
      </section>}
      {done && <section className={`effect ${turn.picks.at(-1)!.role === 'yours' ? '' : 'nobody'}`}>
        <h3>4. Pick from the top <small>code</small></h3>
        <p>{explain(turn)}</p>
      </section>}
    </>
  )
}
