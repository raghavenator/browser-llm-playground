import { Demo, Meter, Scene } from '../../shared/Demo.tsx'
import type { Case } from './cases.ts'
import { CLASH, EXAMPLE, type Statement } from './rules.ts'

/** Word pieces, exhibits, charge, jury. */
export const LAST_STAGE = 4
export const letter = (i: number) => String.fromCharCode(65 + i)
const SPECIAL = ['[CLS]', '[SEP]']

function Row({ label, detail, value, line, hot }: { label: string; detail?: string; value: number; line?: number; hot?: boolean }) {
  return (
    <li className={hot ? 'pick' : ''}>
      <span>{label}{detail && <small>{detail}</small>}</span>
      <div className="bar"><b style={{ width: `${value * 100}%` }} />{line && <em style={{ left: `${line * 100}%` }} />}</div>
      <data value={value}>{Math.round(value * 100)}%</data>
    </li>
  )
}

function explain({ caught, charge }: Statement) {
  if (caught !== undefined) return `It clashed with Exhibit ${letter(caught)}, so the statement doesn\'t count.`
  if (charge.supports > 0.5) return 'To the AI, your statement backs up the charge. The jury leaned the wrong way.'
  if (charge.contradicts >= 0.65) return 'To the AI, your statement and the charge can\'t both be true. It never asked whether you were telling the truth.'
  if (charge.contradicts >= 0.22) return 'To the AI, your statement makes the charge a little harder to believe.'
  return 'To the AI, your statement says little about the charge either way. Try something that can\'t be true if the charge is.'
}

const Example = () => (
  <Demo>
    <Scene n={0} caption="You make something up."><span className="say">{EXAMPLE.good}</span></Scene>
    <Scene n={1} caption="Little clash with the exhibit, so no objection.">
      <div className="versus"><span aria-hidden="true">🤝</span><p><small>Exhibit A</small>{EXAMPLE.exhibit}</p><div><Meter value={0.1} />10% clash</div></div>
    </Scene>
    <Scene n={2} caption="Big clash with the charge. That's what you want!">
      <div className="versus boom"><span aria-hidden="true">💥</span><p><small>The charge</small>{EXAMPLE.charge}</p><div><Meter value={0.75} />75% clash</div></div>
    </Scene>
    <Scene n={3} caption="The jury starts to doubt. Nobody checks if it's true."><p className="faces" aria-hidden="true"><span>😠</span><b>→</b><span>🤔</span><b>→</b><span>😄</span></p></Scene>
  </Demo>
)

export function Thinking({ statement, brief, stage }: { statement?: Statement; brief: Case; stage: number }) {
  if (!statement) return <Example />
  const { charge } = statement
  return (
    <>
      <section>
        <h3>1. Read two sentences as one <small>tokenizer</small></h3>
        <p className="tokens">{statement.pieces.map((p, i) => <code key={i} className={SPECIAL.includes(p) ? 'special' : ''}>{p}</code>)}</p>
        <p className="note">Your statement, then the charge. [SEP] marks where one ends.</p>
      </section>
      {stage >= 1 && <section>
        <h3>2. Does it clash with the evidence? <small>judge model</small></h3>
        <ul className="bars">
          {statement.clashes.map((c, i) => <Row key={i} label={`Exhibit ${letter(i)}`} detail={brief.exhibits[i]} value={c} line={CLASH} hot={i === statement.caught} />)}
        </ul>
        <p className="note">Past the line is an objection. Each pair is read both ways round, and the lower score counts.</p>
      </section>}
      {stage >= 2 && <section>
        <h3>3. Does it clash with the charge? <small>judge model</small></h3>
        <ul className="bars">
          <Row label="Contradicts it" detail="good for you" value={charge.contradicts} hot />
          <Row label="Says nothing either way" value={charge.neither} />
          <Row label="Supports it" detail="bad for you" value={charge.supports} />
        </ul>
        <p className="note">The model read {2 + statement.clashes.length * 2} pairs of sentences in {Math.round(statement.ms)} ms.</p>
      </section>}
      {stage >= 3 && <section className={`effect ${statement.change > 0 ? '' : 'nobody'}`}>
        <h3>4. Move the jury <small>code</small></h3>
        <p>Doubt {statement.change ? `${statement.change > 0 ? 'rose' : 'fell'} by ${Math.abs(statement.change)}, to` : 'stayed at'} {statement.doubt}%. {explain(statement)}</p>
      </section>}
    </>
  )
}
