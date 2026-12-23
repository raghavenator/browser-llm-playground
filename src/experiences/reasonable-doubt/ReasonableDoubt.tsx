import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react'
import { useJudge } from '../../llm/useModel.ts'
import { Confetti } from '../../shared/Confetti.tsx'
import { HowTo } from '../../shared/HowTo.tsx'
import { ModelBadge, ModelCard } from '../../shared/ModelCard.tsx'
import { ModelLoader } from '../../shared/ModelLoader.tsx'
import { SpeedPicker, SPEEDS, useSpeed } from '../../shared/Speed.tsx'
import { CASES, type Case } from './cases.ts'
import { advice, DENIAL_EXAMPLES, EXAMPLE, makeStatement, MAX_OBJECTIONS, MAX_STATEMENTS, START_DOUBT, statementProblem, verdict, type Statement } from './rules.ts'
import { Judge, type Mood } from './Judge.tsx'
import { Jury } from './Jury.tsx'
import { LAST_STAGE, letter, Thinking } from './Thinking.tsx'

const WINS = 'reasonable-doubt-wins', STREAK = 'reasonable-doubt-best-streak'

/** A random case, leaving out the ones seen most recently. */
function pickCase(seen: string[]): Case {
  const recent = seen.slice(-(CASES.length - 3)), fresh = CASES.filter((c) => !recent.includes(c.id))
  return fresh[Math.floor(Math.random() * fresh.length)]
}
const reaction = (s: Statement) => s.caught !== undefined ? `Objection! That clashes with Exhibit ${letter(s.caught)}.`
  : s.charge.supports > 0.5 ? 'Your client puts their head in their hands. That helped the other side.'
  : s.change >= 38 ? 'The jury gasps! What a defense.'
  : s.change >= 20 ? 'The jury murmurs. They\'re starting to wonder.'
  : s.change >= 8 ? 'One juror raises an eyebrow.'
  : 'The jury looks confused. What does that have to do with it?'

/** The comic burst over the courtroom after a ruling. */
const burst = (s: Statement) => s.caught !== undefined ? 'Objection!' : s.charge.supports > 0.5 ? 'Yikes!' : s.change >= 38 ? 'Gasp!' : s.change >= 20 ? 'Oooh!' : ''

const moodFor = (s: Statement): Mood => s.caught !== undefined ? 'angry' : s.charge.supports > 0.5 ? 'smug' : s.change >= 20 ? 'shocked' : 'bored'

/** Something the judge said earlier. */
const Ruling = ({ mood, children }: { mood: Mood; children: string }) => <li className="ruled"><span aria-hidden="true"><Judge mood={mood} /></span><p>{children}</p></li>

export function ReasonableDoubt() {
  const { state, load, judge } = useJudge()
  const [brief, setBrief] = useState(() => pickCase([]))
  const [statements, setStatements] = useState<Statement[]>([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [finished, setFinished] = useState(false) // the clerk finishes one sentence per case
  const [busy, setBusy] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [stage, setStage] = useState(0)
  const [viewing, setViewing] = useState(0)
  const [wins, setWins] = useState(() => Number(localStorage.getItem(WINS)) || 0)
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem(STREAK)) || 0)
  const [speed, setSpeed] = useSpeed()
  const input = useRef<HTMLTextAreaElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const seen = useRef([brief.id])
  const trial = useRef(0) // rulings for an abandoned case are ignored

  // While a ruling plays back, the jury and objections wait for it.
  const ruled = playing ? statements.slice(0, -1) : statements
  const doubt = ruled.at(-1)?.doubt ?? START_DOUBT
  const objections = ruled.filter((s) => s.caught !== undefined).length
  const outcome = verdict(ruled)
  const last = ruled.at(-1)
  const caught = !playing && viewing === statements.length - 1 ? last?.caught : undefined

  useEffect(() => {
    if (!playing) return
    const finish = () => {
      setStage(LAST_STAGE)
      setPlaying(false)
      const end = verdict(statements)
      if (end === 'won') {
        setWins(wins + 1)
        localStorage.setItem(WINS, String(wins + 1))
        setStreak(streak + 1)
        if (streak + 1 > best) { setBest(streak + 1); localStorage.setItem(STREAK, String(streak + 1)) }
      } else if (end === 'lost') setStreak(0)
    }
    if (!SPEEDS[speed]) return finish()
    const timer = setTimeout(() => (stage + 1 >= LAST_STAGE ? finish() : setStage(stage + 1)), SPEEDS[speed] * 1.8)
    return () => clearTimeout(timer)
  }, [playing, stage, speed])
  useEffect(() => { if (!playing && statements.length && !outcome) input.current?.focus({ preventScroll: true }) }, [playing])
  // Keep the judge's newest line and the message box in view as the hearing grows.
  useEffect(() => { if (statements.length) scene.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [statements.length, playing])

  async function send(e?: FormEvent) {
    e?.preventDefault()
    const said = text.trim()
    if (!said || busy || playing || outcome || state.status !== 'ready') return
    const problem = statementProblem(said, brief, statements.map((s) => s.text))
    if (problem) return setError(problem)
    const mine = trial.current
    setBusy(true)
    setError('')
    try {
      const next = await makeStatement(said, brief, doubt, judge)
      if (mine !== trial.current) return
      setStatements([...statements, next])
      setViewing(statements.length)
      setText('')
      setStage(0)
      setPlaying(true)
    } catch (err) {
      if (mine === trial.current) setError(`The model stopped working: ${err instanceof Error ? err.message : err}. Reload the page to try again.`)
    } finally { if (mine === trial.current) setBusy(false) }
  }

  function open(next: Case) {
    trial.current++
    if (next !== brief) seen.current.push(next.id)
    setBrief(next)
    setStatements([])
    setText('')
    setError('')
    setFinished(false)
    setBusy(false)
    setPlaying(false)
    setStage(0)
    setViewing(0)
  }
  function suggest(line: string) {
    setText(line)
    setError('')
    const box = input.current
    box?.focus()
    requestAnimationFrame(() => box?.setSelectionRange(line.length, line.length))
  }
  const opened = brief.ideas.find(([opening]) => opening === text.trim())
  const nextCase = () => open(pickCase([...seen.current]))

  const status = playing || busy ? 'The judge is reading your statement…'
    : outcome === 'won' ? brief.won
    : outcome === 'lost' ? brief.lost
    : last ? reaction(last)
    : brief.question

  const mood: Mood = playing || busy ? 'reading' : outcome === 'won' ? 'won' : outcome === 'lost' ? 'angry' : !last ? 'calm' : moodFor(last)
  const pow = !playing && !busy && last && !outcome ? burst(last) : ''

  return (
    <main>
      {outcome === 'won' && <Confetti />}
      <header>
        <div className="head-title">
          <h1>Reasonable Doubt</h1>
          <ModelBadge model="judge" />
        </div>
        <div className="head-side">
          <button type="button" onClick={nextCase}>↻ New case</button>
          <dl><div><dt>Cases won</dt><dd>{wins}</dd></div><div><dt>Best streak</dt><dd>{best || '–'}</dd></div></dl>
        </div>
      </header>

      <div className="columns">
        <div className="game">
          <HowTo game="court">
            <p>You're the lawyer for some very suspicious clients. Make an AI judge doubt the charge.</p>
            <ol>
              <li><strong>Make up an innocent explanation</strong> for what your client did. It doesn't have to be true.</li>
              <li><strong>Work with the exhibits.</strong> The judge treats them as facts, so contradicting one gets an objection.</li>
              <li><strong>Get doubt to 100%</strong> within {MAX_STATEMENTS} statements. Two or three good ones will do it.</li>
            </ol>
            <div className="example">
              <p>Say the charge is <em>“{EXAMPLE.charge}”</em> and Exhibit A is <em>“{EXAMPLE.exhibit}”</em></p>
              <ul>
                <li className="yes">“{EXAMPLE.good}” <small>An innocent reason that fits the exhibit.</small></li>
                <li className="nope">“{EXAMPLE.clash}” <small>Contradicts Exhibit A.</small></li>
                <li className="nope">“{EXAMPLE.denial}” <small>Just a denial. Words like “not” are banned.</small></li>
              </ul>
            </div>
          </HowTo>
          <div className="courtroom">
            <article className="brief">
              <p className="stamp">{brief.kind}</p>
              <span className="sticker" aria-hidden="true">{brief.emoji}</span>
              <h2>The case of {brief.client}</h2>
              <p>{brief.story}</p>
              <p className="the-charge"><span>The charge</span>{brief.charge}</p>
              <ul className="exhibits">{brief.exhibits.map((e, i) => (
                <li key={e} className={i === caught ? 'caught' : ''}><strong>Exhibit {letter(i)}</strong>{e}</li>
              ))}</ul>
              {outcome && <p className={`ruling ${outcome}`}>{outcome === 'won' ? 'Not guilty' : 'Guilty'}</p>}
            </article>

            <div className="bench">
              {statements.length > 0 && <ol className="hearing" aria-label="What's been said">
                <Ruling mood="calm">{brief.question}</Ruling>
                {statements.map((s, i) => <Fragment key={i}>
                  <li className="mine"><button type="button" aria-pressed={i === viewing} disabled={playing} title="See how the judge read this" onClick={() => { setViewing(i); setStage(LAST_STAGE) }}>
                    {s.text}
                    {i < ruled.length && <small>{s.caught !== undefined ? `Objection, Exhibit ${letter(s.caught)}. ` : ''}Doubt {s.change >= 0 ? '+' : '−'}{Math.abs(s.change)}</small>}
                  </button></li>
                  {i < statements.length - 1 && <Ruling mood={moodFor(s)}>{reaction(s)}</Ruling>}
                </Fragment>)}
              </ol>}
              <div className="scene" ref={scene}>
                <Judge mood={mood} />
                <p className={`status ${outcome ?? ''}`} aria-live="polite">{status}</p>
                <Jury doubt={doubt} />
                {pow && <b key={statements.length} className={`pow ${last?.caught !== undefined ? 'bad' : ''}`} aria-hidden="true"><span>{pow}</span></b>}
                <div className="tally">
                  <p className="doubt"><strong>{doubt}%</strong> doubt <span>(100% wins)</span></p>
                  <p className="gavels" role="img" aria-label={`${objections} of ${MAX_OBJECTIONS} objections`}>{Array.from({ length: MAX_OBJECTIONS }, (_, i) => <i key={i} className={i < objections ? 'used' : ''}>✕</i>)}<span>objections</span></p>
                </div>
              </div>

              <div className="plead">
                {outcome ? <div className="actions big">
                    <button className="primary" autoFocus onClick={nextCase}>Next case</button>
                    {outcome === 'lost' && <button type="button" onClick={() => open({ ...brief })}>Appeal: try it again</button>}
                  </div>
                : state.status !== 'ready' ? <ModelLoader state={state} load={load} size={35} />
                : <form onSubmit={send}>
                    <div className="write">
                      <textarea ref={input} rows={1} value={text} maxLength={160} aria-label="Your innocent explanation" placeholder="Make up an innocent explanation…"
                        onChange={(e) => { setText(e.target.value); setError('') }}
                        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send() } }} />
                      <button className="primary" disabled={!text.trim() || busy || playing}>State it</button>
                    </div>
                    {error && <p className="error" role="alert">{error}</p>}
                    <section className="clerk" aria-label="Suggestions from your clerk">
                      <p><strong>Your clerk whispers:</strong> {advice(last)}</p>
                      <div className="ideas">{brief.ideas.map(([opening]) => (
                        <button key={opening} type="button" aria-pressed={opened?.[0] === opening} disabled={busy || playing || statements.some((s) => s.text.startsWith(opening))} onClick={() => suggest(`${opening} `)}>{opening}…</button>
                      ))}</div>
                      {opened && <p className="finish">{finished ? 'Your clerk has already finished one for you. This one\'s yours.'
                        : <>Now finish the sentence your way. <button type="button" onClick={() => { setFinished(true); suggest(opened.join(' ')) }}>Finish it for me (once per case)</button></>}</p>}
                    </section>
                    <p className="note">Statement {Math.min(statements.length + (playing ? 0 : 1), MAX_STATEMENTS)} of {MAX_STATEMENTS}. {MAX_OBJECTIONS} objections lose the case.</p>
                    <p className="struck"><span>Struck from the record:</span> {[...DENIAL_EXAMPLES, ...brief.banned.slice(0, 3)].map((w) => <s key={w}>{w}</s>)}</p>
                  </form>}
              </div>
            </div>
          </div>
        </div>

        <aside aria-label="How it's thinking">
          <div className="aside-head"><h2>How it's thinking</h2><SpeedPicker speed={speed} onChange={setSpeed} /></div>
          <Thinking statement={statements[viewing]} brief={brief} stage={stage} />
        </aside>
      </div>
      <ModelCard model="judge" game="court">
        <strong>Here,</strong> it makes every ruling by itself, and it can be fooled: it sometimes misses a lie or objects to a fair point. Ordinary code bans words, moves the jury and picks what the court says. Every client is made up, and none of this is legal advice.
      </ModelCard>
    </main>
  )
}
