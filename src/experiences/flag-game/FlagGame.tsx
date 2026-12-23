import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useModel } from '../../llm/useModel.ts'
import { Confetti } from '../../shared/Confetti.tsx'
import { HowTo } from '../../shared/HowTo.tsx'
import { ModelBadge, ModelCard } from '../../shared/ModelCard.tsx'
import { ModelLoader } from '../../shared/ModelLoader.tsx'
import { SpeedPicker, SPEEDS, useSpeed } from '../../shared/Speed.tsx'
import { FLAGS, type Flag } from './flags.ts'
import { FlagSvg } from './FlagSvg.tsx'
import { guessFlags, isSure } from './guess.ts'
import { EMPTY_DRAFT, prepareConcepts, read, toSpec, type Draft, type Reading } from './read.ts'
import { LAST_STAGE, nextStage, Thinking } from './Thinking.tsx'

const BEST = 'flag-best-streak'
const MODE = 'flag-mode'
const MODES = { shown: 'Show the flag', memory: 'From memory' }
type Mode = keyof typeof MODES
const PEEK_COST = 30
const pickFlag = (not?: Flag) => {
  const pool = FLAGS.filter((f) => f !== not)
  return pool[Math.floor(Math.random() * pool.length)]
}

export function FlagGame() {
  const { state, load, embed } = useModel()
  // Read the example phrases early, so the first message isn't slower.
  useEffect(() => { if (state.status === 'ready') prepareConcepts(embed).catch(() => {}) }, [state.status])
  const [target, setTarget] = useState(() => pickFlag())
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [messages, setMessages] = useState<string[]>([])
  /** The AI's answer to each message, by position. */
  const [replies, setReplies] = useState<string[]>([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [reading, setReading] = useState<Reading>()
  const [busy, setBusy] = useState(false)
  const [index, setIndex] = useState(0)
  const [stage, setStage] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [outcome, setOutcome] = useState<'won' | 'gave-up'>()
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST)) || 0)
  const [speed, setSpeed] = useSpeed()
  const [mode, setMode] = useState<Mode>(() => (localStorage.getItem(MODE) === 'memory' ? 'memory' : 'shown'))
  const [peeked, setPeeked] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const log = useRef<HTMLDivElement>(null)

  const steps = reading?.steps ?? []
  const spec = useMemo(() => {
    if (!reading) return toSpec(draft)
    if (!playing) return toSpec(reading.draft)
    // While playing, show the drawing as it was after the last finished phrase.
    return stage === LAST_STAGE ? steps[index].spec : index > 0 ? steps[index - 1].spec : toSpec(draft)
  }, [reading, draft, playing, index, stage])
  const guesses = useMemo(() => guessFlags(spec), [spec])
  const fromMemory = mode === 'memory'
  const hidden = fromMemory && !peeked && !outcome

  // Step through the recorded reading.
  useEffect(() => {
    if (!playing || !reading) return
    const finish = () => {
      setIndex(steps.length - 1)
      setStage(LAST_STAGE)
      setPlaying(false)
      const final = guessFlags(toSpec(reading.draft))
      if (isSure(final) && final[0].flag === target) {
        const points = Math.max(20, 120 - messages.length * 20 - (peeked ? PEEK_COST : 0))
        setOutcome('won')
        setReplies((r) => [...r, `It's ${target.name}! You get ${points} points.`])
        const now = streak + 1
        setStreak(now)
        if (now > best) { setBest(now); localStorage.setItem(BEST, String(now)) }
      } else {
        setReplies((r) => [...r, !final.length ? "I couldn't draw anything from that. Try naming the colors."
          : isSure(final) ? `My guess is ${final[0].flag.name}, but that's not it. What should I change?`
          : `I'm leaning towards ${final[0].flag.name}, but it's too close to call. Can you add a detail?`])
        input.current?.focus({ preventScroll: true })
      }
    }
    if (!SPEEDS[speed]) return finish()
    const timer = setTimeout(() => {
      if (stage < LAST_STAGE) setStage(nextStage(steps[index], stage))
      else if (index < steps.length - 1) { setIndex(index + 1); setStage(0) }
      else finish()
    }, SPEEDS[speed])
    return () => clearTimeout(timer)
  }, [playing, reading, index, stage, speed])

  // Keep the newest message in view.
  useEffect(() => {
    const box = log.current!
    const toEnd = () => box.scrollTo({ top: box.scrollHeight })
    toEnd()
    // Also after rotating a phone or resizing the window.
    const watcher = new ResizeObserver(toEnd)
    watcher.observe(box)
    return () => watcher.disconnect()
  }, [messages, replies, outcome])

  async function send(e?: FormEvent) {
    e?.preventDefault()
    const message = text.trim()
    if (!message || busy || playing || outcome || state.status !== 'ready') return
    if (message.toLowerCase().includes(target.name.toLowerCase())) return setError("That names the country. Describe what you see instead.")
    setError('')
    setBusy(true)
    const from = reading?.draft ?? draft
    try {
      const result = await read(message, from, embed)
      if (!result.steps.length) return setError('There were no words to read. Try naming the colors.')
      setDraft(from)
      setReading(result)
      setMessages((m) => [...m, message])
      setText('')
      setIndex(0)
      setStage(0)
      setPlaying(true)
    } catch (err) {
      setError(`The model stopped working: ${err instanceof Error ? err.message : err}. Reload the page to try again.`)
    } finally { setBusy(false) }
  }

  function reset(next: Flag) {
    setTarget(next)
    setDraft(EMPTY_DRAFT)
    setReading(undefined)
    setMessages([])
    setReplies([])
    setText('')
    setError('')
    setOutcome(undefined)
    if (next !== target) setPeeked(false)
    setPlaying(false)
    input.current?.focus({ preventScroll: true })
  }
  function changeMode(next: Mode) {
    if (next === mode) return
    setMode(next)
    localStorage.setItem(MODE, next)
    // A new flag, because the current one has been seen or named.
    reset(pickFlag(target))
  }
  function giveUp() {
    setPlaying(false)
    setOutcome('gave-up')
    setStreak(0)
  }


  return (
    <main>
      {outcome === 'won' && <Confetti />}
      <header>
        <div className="head-title">
          <h1>Flag Describer</h1>
          <ModelBadge model="minilm" />
        </div>
        <div className="head-side">
        <button type="button" disabled={busy} onClick={() => reset(pickFlag(target))}>↻ New flag</button>
        <dl><div><dt>Streak</dt><dd>{streak}</dd></div><div><dt>Best</dt><dd>{best}</dd></div></dl>
        </div>
      </header>

      <div className="columns">
        <div className="game">
          <HowTo game="flags">
            <ol>
              <li><strong>Describe the flag in words.</strong> Colors, stripes, stars and where they go. {fromMemory && 'You only get its name, but you can reveal it for a few points.'}</li>
              <li><strong>Watch the AI draw it.</strong> It can't see your flag, so it only knows what you tell it.</li>
              <li><strong>Keep adding details</strong> until it guesses the country. Fewer messages score more.</li>
            </ol>
          </HowTo>
          <div className="segments" role="group" aria-label="Game mode">
            {(Object.keys(MODES) as Mode[]).map((m) => <button key={m} aria-pressed={m === mode} onClick={() => changeMode(m)}>{MODES[m]}</button>)}
          </div>
          <div className="flags">
            <figure><figcaption>Your flag: <strong>{target.name}</strong></figcaption>
              {hidden ? <button className="flag cover" onClick={() => { setPeeked(true); input.current?.focus({ preventScroll: true }) }}>Reveal flag<small>costs {PEEK_COST} points</small></button>
                : <FlagSvg key={target.name} spec={target} label="The flag to describe" />}
            </figure>
            <figure><figcaption>The AI's drawing</figcaption>
              {messages.length ? <FlagSvg spec={spec} label="What the AI has drawn so far" /> : <div className="flag blank">Nothing yet</div>}
            </figure>
          </div>

          <section className="chat" aria-label="Chat with the AI">
            <div className="messages" ref={log} role="log" tabIndex={0}>
              <p className="bubble ai"><span className="who">AI: </span>I can't see your flag. What does it look like?</p>
              {messages.map((m, i) => (
                <Fragment key={i}>
                  <p className="bubble you"><span className="who">You: </span>{m}</p>
                  {replies[i] ? <p className={`bubble ai ${outcome === 'won' && i === messages.length - 1 ? 'won' : ''}`}><span className="who">AI: </span>{replies[i]}</p>
                    : playing && <p className="bubble ai typing"><span className="who">AI is reading</span><i /><i /><i /></p>}
                </Fragment>
              ))}
              {outcome === 'gave-up' && <p className="bubble ai"><span className="who">AI: </span>It was {target.name}. Let's try another one.</p>}
            </div>

            <div className="composer">
              {outcome ? <button className="primary" autoFocus onClick={() => reset(pickFlag(target))}>Next flag</button>
              : state.status === 'ready' ? (
                <form onSubmit={send}>
                  <div className="write">
                    <textarea ref={input} rows={1} value={text} maxLength={400} aria-label="Describe the flag"
                      placeholder={messages.length ? 'Add or correct a detail' : 'Describe the flag'}
                      onChange={(e) => { setText(e.target.value); setError('') }}
                      onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send() } }} />
                    <button className="primary" disabled={!text.trim() || busy || playing}>Send</button>
                  </div>
                  {error && <p className="error" role="alert">{error}</p>}
                  <div className="actions">
                    {messages.length > 0 && <button type="button" onClick={() => reset(target)}>Start over</button>}
                    <button type="button" onClick={giveUp}>Give up</button>
                  </div>
                </form>
              ) : (
                <ModelLoader state={state} load={load} />
              )}
            </div>
          </section>

          {messages.length > 0 && guesses.length > 0 && <section className="guesses">
            <h2>Top guesses</h2>
            <ol>{guesses.slice(0, 3).map((g) => (
              <li key={g.flag.name}>
                {hidden ? <span className="flag unseen" /> : <FlagSvg key={g.flag.name} spec={g.flag} label="" />}
                <span>{g.flag.name}</span>
                <div className="bar"><b style={{ width: `${g.confidence * 100}%` }} /></div>
                <data value={g.confidence}>{Math.round(g.confidence * 100)}%</data>
              </li>
            ))}</ol>
          </section>}
        </div>

        <aside aria-label="How it's thinking">
          <div className="aside-head">
            <h2>How it's thinking</h2>
            <SpeedPicker speed={speed} onChange={setSpeed} />
          </div>
          <Thinking steps={steps} index={index} stage={stage} ms={reading?.ms ?? 0}
            onPick={(i) => { if (!playing) { setIndex(i); setStage(LAST_STAGE) } }} />
        </aside>
      </div>
      <ModelCard model="minilm" game="flags">
        <strong>Here,</strong> it works out which flag part you mean, so “moon shape” finds the crescent. Ordinary code handles colors, numbers and places, draws the flag, compares it with real ones and writes the chat replies.
      </ModelCard>
    </main>
  )
}
