import { useEffect, useRef, useState, type FormEvent } from 'react'
import { TEMPERATURES, type Temperature } from '../../llm/temperature.ts'
import { useWriter } from '../../llm/useModel.ts'
import type { Question, Written } from '../../llm/writer.ts'
import { ModelLoader } from '../../shared/ModelLoader.tsx'
import { SpeedPicker, SPEEDS, useSpeed } from '../../shared/Speed.tsx'
import { guessProblem, isSame, MAX_POINTS, OPENINGS, ROUNDS, scoreRound, type Round } from './rules.ts'
import { LAST_STAGE, percent, Thinking } from './Thinking.tsx'

const BEST = 'next-word-best'
const LONG_SHOT = 0.05
/** Story text; `round` marks a word that was guessed at. */
type Part = Written & { round?: number }
const points = (n: number) => `${n} point${n === 1 ? '' : 's'}`
const place = (n: number) => (n === 1 ? 'favorite' : `number ${n} choice`)

export function NextWord() {
  const { state, load, writer } = useWriter()
  const [opening, setOpening] = useState(() => OPENINGS[Math.floor(Math.random() * OPENINGS.length)])
  const [story, setStory] = useState<Part[]>([])
  const [toWrite, setToWrite] = useState<Written[]>([])
  const [question, setQuestion] = useState<Question>()
  const [rounds, setRounds] = useState<Round[]>([])
  const [phase, setPhase] = useState<'thinking' | 'writing' | 'asking' | 'checking' | 'revealing' | 'revealed'>('thinking')
  const [stage, setStage] = useState(0)
  const [viewing, setViewing] = useState<number>()
  const [guess, setGuess] = useState('')
  const [error, setError] = useState('')
  const [temperature, setTemperature] = useState<Temperature>('Medium')
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST)) || 0)
  const [speed, setSpeed] = useSpeed()
  const input = useRef<HTMLInputElement>(null)
  const nextIds = useRef<number[]>([])
  const game = useRef(0) // answers for an abandoned story are ignored

  const score = rounds.reduce((s, r) => s + r.points, 0)
  const revealing = phase === 'revealing'
  const shownScore = revealing ? score - rounds.at(-1)!.points : score
  const over = phase === 'revealed' && rounds.length === ROUNDS
  const round = viewing === undefined ? undefined : rounds[viewing]

  const broke = (err: unknown) => setError(`The model stopped working: ${err instanceof Error ? err.message : err}. Reload the page to try again.`)

  async function writeOn(ids: number[] | Promise<number[]>) {
    const mine = game.current
    setPhase('thinking')
    setViewing(undefined)
    try {
      const { written, question } = await writer.write(await ids, temperature)
      if (mine !== game.current) return
      setToWrite(written)
      setQuestion(question)
      setPhase('writing')
    } catch (err) { if (mine === game.current) broke(err) }
  }

  // Start writing once the model is ready, and again for each new opening.
  useEffect(() => {
    if (state.status !== 'ready') return
    game.current++
    void writeOn(writer.start(opening))
  }, [state.status, opening])

  // Show the AI's words one at a time, then ask.
  useEffect(() => {
    if (phase !== 'writing') return
    if (!SPEEDS[speed] || !toWrite.length) {
      setStory((s) => [...s, ...toWrite])
      setToWrite([])
      setPhase('asking')
      return
    }
    const timer = setTimeout(() => {
      setStory((s) => [...s, toWrite[0]])
      setToWrite(toWrite.slice(1))
    }, SPEEDS[speed] / 3)
    return () => clearTimeout(timer)
  }, [phase, toWrite, speed])
  useEffect(() => { if (phase === 'asking') input.current?.focus({ preventScroll: true }) }, [phase])

  // Reveal the odds, then the AI's pick.
  useEffect(() => {
    if (!revealing) return
    const finish = () => {
      const last = rounds.at(-1)!
      setStory((s) => [...s, { text: ` ${last.picked.word}`, chance: last.picked.odds[last.temperature], round: rounds.length - 1 }])
      setStage(LAST_STAGE)
      setPhase('revealed')
      if (rounds.length === ROUNDS && score > best) { setBest(score); localStorage.setItem(BEST, String(score)) }
    }
    if (!SPEEDS[speed]) return finish()
    const timer = setTimeout(() => (stage + 1 >= LAST_STAGE ? finish() : setStage(stage + 1)), SPEEDS[speed] * (stage ? 3 : 1))
    return () => clearTimeout(timer)
  }, [phase, stage, speed])

  async function send(e: FormEvent) {
    e.preventDefault()
    if (phase !== 'asking' || !question) return
    const problem = guessProblem(guess)
    if (problem) return setError(problem)
    const mine = game.current
    setPhase('checking')
    try {
      const answer = await writer.answer(question.ids, guess.trim(), temperature)
      if (mine !== game.current) return
      nextIds.current = answer.ids
      setRounds([...rounds, scoreRound(question, answer, temperature)])
      setViewing(rounds.length)
      setGuess('')
      setError('')
      setStage(0)
      setPhase('revealing')
    } catch (err) { if (mine === game.current) broke(err) }
  }

  function restart() {
    const others = OPENINGS.filter((o) => o !== opening)
    game.current++
    setOpening(others[Math.floor(Math.random() * others.length)])
    setStory([])
    setToWrite([])
    setQuestion(undefined)
    setRounds([])
    setViewing(undefined)
    setGuess('')
    setError('')
    setStage(0)
    setPhase('thinking')
  }

  const last = rounds.at(-1)
  const status = state.status !== 'ready' ? 'Load the AI and it will start a story.'
    : phase === 'thinking' ? 'The AI is thinking…'
    : phase === 'writing' ? 'The AI is writing…'
    : phase === 'asking' ? 'What word do you think the AI will write next?'
    : phase === 'checking' || revealing ? 'Checking the odds…'
    : over ? `Story finished: ${score} of ${ROUNDS * MAX_POINTS} points.`
    : last!.points === 0 ? `“${last!.guess.word}” wasn't in the AI's top ten. No points.`
    : `“${last!.guess.word}” was the AI's ${place(last!.rank)}. ${points(last!.points)}!`

  return (
    <main>
      <header>
        <div>
          <h1>Next Word</h1>
          <p>The AI writes a story one word at a time. Guess the word it's most likely to write next.</p>
        </div>
        <div className="head-side">
          <button type="button" disabled={state.status !== 'ready'} onClick={restart}>↻ New story</button>
          <dl><div><dt>Score</dt><dd>{shownScore}</dd></div><div><dt>Best</dt><dd>{best || '–'}</dd></div></dl>
        </div>
      </header>

      <div className="columns">
        <div className="game">
          <p className="status" aria-live="polite">{status}</p>
          <div className="story">
            <p>
              {opening}
              {story.map((p, i) => {
                const word = p.text.trimStart(), space = p.text.slice(0, p.text.length - word.length)
                return <span key={i}>{space}{p.round !== undefined ? <mark>{word}</mark>
                  : p.chance < LONG_SHOT ? <span className="long-shot" title={`${percent(p.chance)} chance`}>{word}</span> : word}</span>
              })}
              {(phase === 'asking' || phase === 'checking' || revealing) && <> <span className="gap">{phase === 'asking' ? guess.trim() || '?' : last && revealing ? last.guess.word : guess.trim()}</span></>}
            </p>
          </div>
          <p className="note key"><mark>Highlighted</mark> words are the ones you guessed at. <span className="long-shot">Underlined</span> words had less than a 5% chance.</p>

          {state.status !== 'ready' ? <ModelLoader state={state} load={load} size={25} />
          : over ? <button className="primary" autoFocus onClick={restart}>New story</button>
          : phase === 'revealed' ? <button className="primary" autoFocus onClick={() => writeOn(nextIds.current)}>Continue the story</button>
          : <form onSubmit={send}>
              <div className="write">
                <input ref={input} value={guess} maxLength={30} autoComplete="off" autoCapitalize="off" aria-label="Your guess for the next word"
                  placeholder="Your guess" onChange={(e) => { setGuess(e.target.value); setError('') }} />
                <button className="primary" disabled={!guess.trim() || phase !== 'asking'}>Guess</button>
              </div>
              <p className="note">Word {Math.min(rounds.length + (revealing ? 0 : 1), ROUNDS)} of {ROUNDS}. The AI's favorite scores 3, its next two score 2, and the rest of its top ten score 1.</p>
            </form>}
          {error && <p className="error" role="alert">{error}</p>}

          <div className="setting">
            <h2 id="temperature">Temperature</h2>
            <div className="segments small" role="group" aria-labelledby="temperature">
              {(Object.keys(TEMPERATURES) as Temperature[]).map((t) => <button key={t} type="button" aria-pressed={t === temperature} onClick={() => setTemperature(t)}>{t}</button>)}
            </div>
            <p className="note">How adventurous the AI is with the words it writes from here on.</p>
          </div>

          {rounds.length > 0 && !revealing && <section>
            <h2>Your guesses</h2>
            <ol className="clues">{rounds.map((r, i) => (
              <li key={i}><button type="button" aria-pressed={i === viewing} onClick={() => { setViewing(i); setStage(LAST_STAGE) }}>
                <strong>{r.guess.word}</strong>, {points(r.points)}
                <small>{isSame(r.guess, r.picked) ? 'The AI wrote the same word' : `The AI wrote ${r.picked.word}`}</small>
              </button></li>
            ))}</ol>
          </section>}
        </div>

        <aside aria-label="How it's thinking">
          <div className="aside-head"><h2>How it's thinking</h2><SpeedPicker speed={speed} onChange={setSpeed} /></div>
          <Thinking question={round?.question ?? (phase === 'asking' || phase === 'checking' ? question : undefined)} round={round} stage={stage} temperature={temperature} />
        </aside>
      </div>
    </main>
  )
}
