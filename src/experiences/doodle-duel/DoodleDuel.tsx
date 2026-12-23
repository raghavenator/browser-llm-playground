import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { toPixels, type Point } from '../../llm/pixels.ts'
import { useDoodler } from '../../llm/useModel.ts'
import { Confetti } from '../../shared/Confetti.tsx'
import { HowTo } from '../../shared/HowTo.tsx'
import { ModelBadge, ModelCard } from '../../shared/ModelCard.tsx'
import { ModelLoader } from '../../shared/ModelLoader.tsx'
import { isRight, MAX_STARS, pickWords, ROUNDS, SECONDS, SECONDS_PER_STAR, starsFor, type ChalkStroke, type Look, type Result } from './rules.ts'
import { Thinking } from './Thinking.tsx'

const BEST = 'doodle-duel-best-of-30' // older scores were out of 18
const WIDTH = 400, HEIGHT = 300
const CHALKS = { White: '#f7f5ec', Yellow: '#ffe27a', Pink: '#ffa9c0', Blue: '#9fd8ff', Green: '#a9ecb4' }
const NEXT_AFTER = 4000
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const starText = (n: number) => count(n, 'star')

function Doodle({ strokes }: { strokes: ChalkStroke[] }) {
  return <>{strokes.map((s, i) => <polyline key={i} stroke={s.color} points={(s.points.length > 1 ? s.points : [s.points[0], s.points[0]]).map((p) => p.join()).join(' ')} />)}</>
}

export function DoodleDuel() {
  const { state, load, doodler } = useDoodler()
  const [words, setWords] = useState(() => pickWords())
  const [results, setResults] = useState<Result[]>([])
  const [strokes, setStrokes] = useState<ChalkStroke[]>([])
  const [chalk, setChalk] = useState(CHALKS.White)
  const [timed, setTimed] = useState(true)
  const [seconds, setSeconds] = useState(0)
  const [look, setLook] = useState<Look>()
  const [viewing, setViewing] = useState<number>()
  const [error, setError] = useState('')
  const [phase, setPhase] = useState<'drawing' | 'shown' | 'over'>('drawing')
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST)) || 0)
  const board = useRef<SVGSVGElement>(null)
  const pen = useRef<number>(undefined)
  const trail = useRef<string[]>([])
  const looking = useRef(false)

  const round = phase === 'drawing' ? results.length : results.length - 1
  const word = words[round]
  const last = results.at(-1)
  const score = results.reduce((s, r) => s + r.stars, 0)
  const ready = state.status === 'ready'
  // Always the newest values, for looks that finish later.
  const now = useRef({ strokes, word, phase, seconds, results, words })
  now.current = { strokes, word, phase, seconds, results, words }

  function finish(solved: boolean, seen = look) {
    const { strokes, word, seconds, results } = now.current
    if (now.current.phase !== 'drawing') return
    now.current.phase = 'shown'
    pen.current = undefined
    setResults([...results, { word, strokes, seconds, solved, stars: !solved ? 0 : timed ? starsFor(seconds) : 1, look: seen }])
    setPhase('shown')
  }

  // Look again whenever the doodle changes, one look at a time.
  useEffect(() => {
    if (!ready || phase !== 'drawing' || !strokes.length || looking.current) return
    looking.current = true
    const seen = strokes, target = words
    const pixels = toPixels(seen.map((s) => s.points))
    doodler.look(pixels).then((sight) => {
      const at = now.current
      if (at.phase !== 'drawing' || at.words !== target || at.word !== word || !at.strokes.length) return
      if (trail.current.at(-1) !== sight.top[0].name) trail.current = [...trail.current, sight.top[0].name]
      const next = { ...sight, pixels, trail: trail.current }
      setLook(next)
      if (isRight(sight, word)) finish(true, next)
    }).catch((e) => setError(`The model stopped working: ${e instanceof Error ? e.message : e}. Reload the page to try again.`))
      .finally(() => {
        looking.current = false
        // Something was drawn meanwhile: look at that too.
        if (now.current.strokes !== seen) setStrokes((s) => [...s])
      })
  }, [strokes, ready, phase])

  // The clock starts with the first line, and stops while another tab or game is open.
  const running = timed && ready && phase === 'drawing' && (strokes.length > 0 || seconds > 0)
  useEffect(() => {
    if (!running) return
    let before = performance.now()
    const timer = setInterval(() => {
      const time = performance.now(), passed = (time - before) / 1000
      before = time
      if (!document.hidden && board.current?.getBoundingClientRect().width) setSeconds((s) => s + Math.min(passed, 1))
    }, 100)
    return () => clearInterval(timer)
  }, [running])
  useEffect(() => { if (running && seconds >= SECONDS) finish(false) }, [seconds, running])

  function nextRound() {
    setStrokes([])
    setSeconds(0)
    setLook(undefined)
    setViewing(undefined)
    trail.current = []
    pen.current = undefined
    setPhase('drawing')
  }
  // Move on by itself after showing the result.
  useEffect(() => {
    if (phase !== 'shown') return
    const timer = setTimeout(() => {
      if (results.length < ROUNDS) nextRound()
      // Keep the finished doodle's thinking up until the next one is started.
      setViewing(results.length - 1)
      if (results.length < ROUNDS) return
      setPhase('over')
      if (timed && score > best) { setBest(score); localStorage.setItem(BEST, String(score)) }
    }, NEXT_AFTER)
    return () => clearTimeout(timer)
  }, [phase])

  function restart() {
    setWords(pickWords(words))
    setResults([])
    setError('')
    nextRound()
  }
  function changeTimed(next: boolean) {
    if (next === timed) return
    setTimed(next)
    restart()
  }

  const at = (e: { clientX: number; clientY: number }): Point => {
    const box = board.current!.getBoundingClientRect()
    return [Math.round((e.clientX - box.left) / box.width * WIDTH), Math.round((e.clientY - box.top) / box.height * HEIGHT)]
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!ready || phase !== 'drawing' || pen.current !== undefined || e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pen.current = e.pointerId
    setViewing(undefined)
    const point = at(e)
    setStrokes((s) => [...s, { color: chalk, points: [point] }])
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    if (e.pointerId !== pen.current) return
    const events = e.nativeEvent.getCoalescedEvents?.() ?? []
    const points = (events.length ? events : [e]).map(at)
    setStrokes((s) => {
      const line = s.at(-1)
      if (!line) return s
      const added = [...line.points]
      for (const p of points) if (Math.hypot(p[0] - added.at(-1)![0], p[1] - added.at(-1)![1]) >= 2) added.push(p)
      return added.length === line.points.length ? s : [...s.slice(0, -1), { ...line, points: added }]
    })
  }
  const up = (e: PointerEvent) => { if (e.pointerId === pen.current) pen.current = undefined }
  const rub = (next: ChalkStroke[]) => {
    pen.current = undefined
    setStrokes(next)
    if (!next.length) { setLook(undefined); trail.current = [] }
  }

  const guess = look?.top[0]
  const says = !ready ? 'Wake me up and I\'ll guess your doodles.'
    : phase === 'over' ? (score >= ROUNDS * 2 ? 'You draw, I guess. What a team!' : 'Good doodling! Want another go?')
    : phase === 'shown' ? (last!.solved ? `It's ${last!.word}!` : guess ? `I give up. I thought it was ${guess.name}.` : 'I never got to see that one.')
    : !guess ? 'I\'m watching…'
    : guess.chance > 0.6 ? `I'm pretty sure: ${guess.name}.` : guess.chance > 0.25 ? `Could it be… ${guess.name}?` : `Hmm… ${guess.name}?`
  const status = !ready ? 'Load the AI, then start drawing.'
    : phase === 'over' ? `All done: ${results.filter((r) => r.solved).length} of ${ROUNDS} doodles guessed${timed ? `, ${score} of ${ROUNDS * MAX_STARS} stars` : ''}.`
    : phase === 'shown' ? (last!.solved ? `Got it${timed ? ` in ${count(Math.max(1, Math.round(last!.seconds)), 'second')}. ${last!.stars} out of ${MAX_STARS} stars!` : '!'}` : `The word was “${last!.word}”.`)
    : <>Draw <strong className="word-to-draw">{word}</strong></>
  const viewed = viewing === undefined ? undefined : results[viewing]

  return (
    <main>
      {phase === 'shown' && last!.solved && <Confetti key={results.length} pieces={30} />}
      <header>
        <div className="head-title">
          <h1>Doodle Duel</h1>
          <ModelBadge model="doodles" />
        </div>
        <div className="head-side">
          <button type="button" onClick={restart}>↻ New words</button>
          <dl><div><dt>Stars</dt><dd>{score}</dd></div><div><dt>Best</dt><dd>{best || '–'}</dd></div></dl>
        </div>
      </header>

      <div className="columns">
        <div className="game">
          <HowTo game="doodles">
            <ol>
              <li><strong>Draw the word</strong> on the chalkboard. The clock starts with your first line.</li>
              <li><strong>The AI guesses while you're still drawing</strong>, so keep going until it gets it.</li>
              <li><strong>Be quick.</strong> The faster it guesses, the more stars you get. A game is {ROUNDS} doodles.</li>
            </ol>
          </HowTo>
          <div className="task">
            <p className="status" aria-live="polite">{status}</p>
            {timed && phase !== 'over' && <span className={`clock ${SECONDS - seconds <= 10 ? 'low' : ''}`} role="timer">{Math.max(0, Math.ceil(SECONDS - seconds))}</span>}
          </div>

          {phase === 'over' ? <button className="primary" autoFocus onClick={restart}>Play again</button> : <>
            <p className="says">{says}</p>
            <div className="frame"><svg ref={board} className="chalkboard" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Chalkboard. Draw ${word} here`}
              onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
              {ready && !strokes.length && <text x={WIDTH / 2} y={HEIGHT / 2} textAnchor="middle">Draw here</text>}
              <Doodle strokes={strokes} />
            </svg></div>
            {!ready ? <ModelLoader state={state} load={load} size={18} /> : (
              <div className="tray">
                <div className="chalks" role="group" aria-label="Chalk color">
                  {Object.entries(CHALKS).map(([name, color]) => <button key={name} type="button" aria-label={name} title={name} aria-pressed={color === chalk} style={{ background: color }} onClick={() => setChalk(color)} />)}
                </div>
                <div className="actions">
                  <button type="button" disabled={!strokes.length || phase !== 'drawing'} onClick={() => rub(strokes.slice(0, -1))}>Undo</button>
                  <button type="button" disabled={!strokes.length || phase !== 'drawing'} onClick={() => rub([])}>Wipe</button>
                  <button type="button" disabled={phase !== 'drawing'} onClick={() => finish(false)}>Skip word</button>
                </div>
              </div>
            )}
          </>}
          <div className="progress">
            <ol className="rounds" aria-label="Stars for each doodle">{words.map((_, i) => {
              const r = results[i]
              return <li key={i} className={r ? `p${r.stars}` : i === round ? 'now' : ''} aria-label={`Doodle ${i + 1}: ${r ? starText(r.stars) : 'not drawn yet'}`}>{r ? r.stars : ''}</li>
            })}</ol>
            <div className="segments" role="group" aria-label="Timer">
              <button type="button" aria-pressed={timed} onClick={() => changeTimed(true)}>{SECONDS} seconds</button>
              <button type="button" aria-pressed={!timed} onClick={() => changeTimed(false)}>No timer</button>
            </div>
          </div>
          <p className="note">{timed ? `Stars are for speed: ${MAX_STARS} if the AI guesses within ${SECONDS_PER_STAR} seconds, then one fewer every ${SECONDS_PER_STAR} seconds.` : 'With no timer, each doodle the AI guesses earns 1 star.'}</p>
          {error && <p className="error" role="alert">{error}</p>}

          {results.length > 0 && <section>
            <h2>Your doodles</h2>
            <ol className="gallery">{results.map((r, i) => (
              <li key={i}><button type="button" aria-pressed={i === viewing} onClick={() => setViewing(i)}>
                <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true"><Doodle strokes={r.strokes} /></svg>
                <span>{r.word}<small>{r.solved ? 'Guessed' : r.look ? `AI saw ${r.look.top[0].name}` : 'Skipped'}</small></span>
              </button></li>
            ))}</ol>
          </section>}
        </div>

        <aside aria-label="How it's thinking">
          <div className="aside-head"><h2>How it's thinking</h2>{viewed && <span className="about-doodle">about your <strong>{viewed.word}</strong></span>}</div>
          {viewed && phase === 'drawing' && !strokes.length && !seconds && <p className="note">Take your time. {timed ? 'The clock starts' : 'This changes'} when you draw your first line.</p>}
          <Thinking look={viewed ? viewed.look : look} word={viewed?.word ?? word} />
        </aside>
      </div>
      <ModelCard model="doodles" game="doodles">
        <strong>Here,</strong> it makes every guess by itself, from the shape alone. Ordinary code shrinks your doodle, runs the clock and writes what the AI says.
      </ModelCard>
    </main>
  )
}
