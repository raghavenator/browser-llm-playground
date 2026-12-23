import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { toPixels, type Point, type Stroke } from '../../llm/pixels.ts'
import { useDoodler } from '../../llm/useModel.ts'
import { Confetti } from '../../shared/Confetti.tsx'
import { HowTo } from '../../shared/HowTo.tsx'
import { ModelBadge, ModelCard } from '../../shared/ModelCard.tsx'
import { ModelLoader } from '../../shared/ModelLoader.tsx'
import { Guard, type Mood } from './Guard.tsx'
import { check, extend, HEIGHT, HINT_PAY, INK, ITEMS_PER_TRIP, lengthOf, LINES, pack, PAY, payFor, SLIP, WIDTH, type Check, type Look, type Result } from './rules.ts'
import { Lines, Thinking } from './Thinking.tsx'

const BEST = 'doodle-smuggler-best'
const capital = (s: string) => s[0].toUpperCase() + s.slice(1)
const plain = (name: string) => name.replace(/^The /, '')
const withA = (name: string) => name.startsWith('The ') ? name.replace('The', 'the') : `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`

const WAVED_THROUGH = [
  (x: string) => `${x} detected. Enjoy your vacation!`,
  (x: string) => `One harmless ${x.toLowerCase()}. Move along.`,
  (x: string) => `${x}? My mother has one. Go ahead!`,
  (x: string) => `Ah, a classic ${x.toLowerCase()}. Have a nice flight!`,
  (x: string) => `${x} confirmed. I am never wrong.`,
]
const DESTINATIONS = ['Paris', 'Tokyo', 'Cairo', 'Lima', 'Oslo']
const RANKS: [number, string][] = [[1400, 'International master of disguise'], [1000, 'Seasoned smuggler'], [600, 'Shifty tourist'], [200, 'Nervous beginner'], [0, 'Please step into this room']]

export function DoodleSmuggler() {
  const { state, load, doodler } = useDoodler()
  const [items, setItems] = useState(() => pack())
  const [results, setResults] = useState<Result[]>([])
  const [lines, setLines] = useState<Stroke[]>([])
  const [drawing, setDrawing] = useState(false)
  const [checks, setChecks] = useState<Check[]>([])
  const [look, setLook] = useState<Look>()
  const [hinted, setHinted] = useState(false)
  const [phase, setPhase] = useState<'drawing' | 'cleared' | 'busted' | 'over'>('drawing')
  const [viewing, setViewing] = useState<number>()
  const [error, setError] = useState('')
  const [again, setAgain] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST)) || 0)
  const screen = useRef<SVGSVGElement>(null)
  const pen = useRef<number>(undefined)
  const looking = useRef(false)

  const ready = state.status === 'ready'
  const round = phase === 'drawing' ? results.length : results.length - 1
  const item = items[round]
  const last = checks.at(-1)
  const earned = results.reduce((s, r) => s + r.pay, 0)
  const checking = !drawing && lines.length > checks.length
  // Always the newest values, for looks that finish later.
  const now = useRef({ lines, drawing, item, phase, checks })
  now.current = { lines, drawing, item, phase, checks }

  // Look while a line is being drawn, one look at a time, and rule on it once it's finished.
  useEffect(() => {
    if (!ready || phase !== 'drawing' || looking.current) return
    looking.current = true
    const seen = lines, wasDrawing = drawing, pixels = toPixels([...item.doodle, ...seen])
    doodler.look(pixels).then((sight) => {
      const at = now.current
      if (at.item !== item || at.phase !== 'drawing') return
      const next = { ...sight, pixels }
      setLook(next)
      if (at.lines !== seen || at.drawing || wasDrawing || seen.length <= at.checks.length) return
      const ruling = check(sight, item), all = [...at.checks, ruling]
      setChecks(all)
      if (ruling.ruling !== 'cleared' && all.length < LINES) return
      const passed = ruling.ruling === 'cleared', pay = passed ? payFor(all.length, hinted) : 0
      now.current.phase = passed ? 'cleared' : 'busted'
      setPhase(passed ? 'cleared' : 'busted')
      setResults((r) => [...r, { item, lines: seen, checks: all, pay, look: next }])
    }).catch((e) => setError(`The model stopped working: ${e instanceof Error ? e.message : e}. Reload the page to try again.`))
      .finally(() => {
        looking.current = false
        const at = now.current
        // Something changed meanwhile: look again.
        if (at.lines !== seen || at.drawing !== wasDrawing || at.item !== item) setAgain((n) => n + 1)
      })
  }, [lines, drawing, ready, phase, item, again])

  function clear() {
    pen.current = undefined
    setLines([])
    setDrawing(false)
    setChecks([])
    setHinted(false)
    setViewing(undefined)
  }
  function next() {
    if (results.length < ITEMS_PER_TRIP) { clear(); setLook(undefined); return setPhase('drawing') }
    setViewing(results.length - 1)
    setPhase('over')
    if (earned > best) { setBest(earned); localStorage.setItem(BEST, String(earned)) }
  }
  function restart() {
    clear()
    setLook(undefined)
    setError('')
    setItems(pack(items))
    setResults([])
    setPhase('drawing')
  }
  function hint() {
    clear()
    setHinted(true)
  }

  const at = (e: { clientX: number; clientY: number }): Point => {
    const box = screen.current!.getBoundingClientRect()
    const inside = (n: number, max: number) => Math.round(Math.min(max, Math.max(0, n)))
    return [inside((e.clientX - box.left) / box.width * WIDTH, WIDTH), inside((e.clientY - box.top) / box.height * HEIGHT, HEIGHT)]
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!ready || phase !== 'drawing' || pen.current !== undefined || checking || lines.length >= LINES || e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pen.current = e.pointerId
    setViewing(undefined)
    setDrawing(true)
    const point = at(e)
    setLines((l) => [...l, [point]])
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    if (e.pointerId !== pen.current) return
    const events = e.nativeEvent.getCoalescedEvents?.() ?? []
    const points = (events.length ? events : [e]).map(at)
    setLines((l) => {
      const line = l.at(-1)
      if (!line) return l
      const longer = points.reduce(extend, line)
      return longer === line ? l : [...l.slice(0, -1), longer]
    })
  }
  function up(e: PointerEvent) {
    if (e.pointerId !== pen.current) return
    pen.current = undefined
    setDrawing(false)
    setLines((l) => (l.length && lengthOf(l.at(-1)!) < SLIP ? l.slice(0, -1) : l))
  }

  const ink = drawing ? 1 - lengthOf(lines.at(-1)!) / INK : 1
  const left = LINES - lines.length
  const mood: Mood = !ready ? 'asleep' : phase === 'over' ? (earned >= 600 ? 'fooled' : 'waiting') : phase === 'cleared' ? 'fooled' : phase === 'busted' ? 'alarmed'
    : drawing || checking ? 'scanning' : !last ? 'waiting' : last.ruling === 'puzzled' ? 'puzzled' : 'suspicious'
  const says = !ready ? 'Zzz… wake me up when there\'s luggage.'
    : phase === 'over' ? (earned ? results.every((r) => r.pay) ? 'Five honest travelers in a row! What a lovely day.' : `I caught ${results.filter((r) => !r.pay).length} of 5. The rest were very honest people.` : 'Five out of five caught. I love this job.')
    : phase === 'cleared' ? WAVED_THROUGH[(round + results[round].checks.length) % WAVED_THROUGH.length](capital(last!.name))
    : phase === 'busted' ? (last!.ruling === 'puzzled' ? 'I don\'t know what that is, so it\'s mine now.' : `${capital(plain(last!.name))}! I knew it! Seize that bag!`)
    : drawing || checking ? 'Scanning…'
    : !last ? `Halt! That looks like ${withA(item.name)} to me.`
    : last.ruling === 'spotted' ? `Nice try. That's still ${withA(item.name)}.`
    : last.ruling === 'worse' ? `Now it's ${withA(last.name)}?! That's banned too!`
    : `Hmm. Maybe ${last.name}? I'm only ${Math.round(last.chance * 100)}% sure. Suspicious.`
  const shown = viewing === undefined ? undefined : results[viewing]

  return (
    <main>
      {phase === 'cleared' && <Confetti key={results.length} pieces={30} />}
      <header>
        <div className="head-title"><h1>Doodle Smuggler</h1><ModelBadge model="doodles" /></div>
        <div className="head-side">
          <button type="button" onClick={restart}>↻ New trip</button>
          <dl><div><dt>Earned</dt><dd>${earned}</dd></div><div><dt>Best</dt><dd>{best ? `$${best}` : '–'}</dd></div></dl>
        </div>
      </header>

      <div className="columns">
        <div className="game">
          <HowTo game="smuggler">
            <p>Every bag has something banned in it. Disguise it so the robot guard thinks it's something harmless.</p>
            <ol>
              <li><strong>Draw on the X-ray.</strong> You get {LINES} lines, and each one has limited ink.</li>
              <li><strong>The guard checks after every line.</strong> It has to be at least 40% sure it's something harmless.</li>
              <li><strong>Use fewer lines to earn more:</strong> ${PAY.join(', $')}. A trip is {ITEMS_PER_TRIP} bags.</li>
            </ol>
          </HowTo>

          <div className="checkpoint">
            {phase === 'over' ? <div className="pass">
                <div className="pass-main"><span aria-hidden="true">🛬</span><div><p className="cargo">You've landed</p><p className="excuse">You made <strong>${earned}</strong> of ${ITEMS_PER_TRIP * PAY[0]}. Rank: <strong>{RANKS.find(([from]) => earned >= from)![1]}</strong></p></div></div>
              </div>
              : <div className="pass" key={item.name}>
                <div className="pass-main"><span aria-hidden="true">{item.emoji}</span>
                  <div><p className="cargo"><small>Smuggle this:</small>{capital(item.name)}</p><p className="excuse">{item.excuse}</p></div></div>
                <dl className="stub"><div><dt>To</dt><dd>{DESTINATIONS[round]}</dd></div><div><dt>Bag</dt><dd>{round + 1} of {ITEMS_PER_TRIP}</dd></div></dl>
              </div>}

            <div className="booth"><p className="hanging" aria-hidden="true"><b>🛃</b> Security <b>→</b></p><i className="plane" aria-hidden="true">✈</i><Guard mood={mood} /><p className="status" aria-live="polite">{says}</p></div>

            {phase !== 'over' && <div className="xray">
              <svg ref={screen} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`X-ray of ${item.name}. Draw on it to disguise it`} className={ready && phase === 'drawing' ? 'live' : ''}
                onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
                <path className="suitcase" d="M150 34V18q0-10 10-10h80q10 0 10 10v16M34 34h332q18 0 18 18v220q0 18-18 18H34q-18 0-18-18V52q0-18 18-18z" />
                <Lines strokes={item.doodle} className="cargo-lines" />
                {hinted && !lines.length && <Lines strokes={[item.hint.line]} className="ghost" />}
                <Lines strokes={lines} className="fresh" />
              </svg>
              {(checking || drawing) && <i className="beam" aria-hidden="true" />}
              {phase === 'cleared' && <b className="verdict">Cleared<small>as {plain(last!.name)}, +${results[round].pay}</small></b>}
              {phase === 'busted' && <b className="verdict bad">Busted</b>}
            </div>}
            <div className="belt" aria-hidden="true" />

            <div className="counter">
              {!ready ? <ModelLoader state={state} load={load} size={18} />
              : phase === 'over' ? <button className="primary" autoFocus onClick={restart}>Pack another trip</button>
              : phase !== 'drawing' ? <>
                  <button className="primary" autoFocus onClick={next}>{results.length < ITEMS_PER_TRIP ? 'Next bag' : 'See how you did'}</button>
                  {phase === 'busted' && <p>One line could have made it look like {withA(item.hint.looksLike)}.</p>}
                </>
              : <>
                  <div className="pens" role="img" aria-label={`${left} of ${LINES} lines left`}>{PAY.map((pay, i) => (
                    <span key={i} className={i < checks.length ? 'spent' : i === checks.length ? 'now' : ''}><i><b style={{ width: `${(i < checks.length || (i < lines.length && !drawing) ? 0 : i === checks.length ? ink : 1) * 100}%` }} /></i>${hinted ? Math.min(pay, HINT_PAY) : pay}</span>
                  ))}</div>
                  {hinted ? <p>{lines.length ? 'The guard has seen that now. Keep going!' : <>Trace the dotted line. Word is, it'll look like <strong>{withA(item.hint.looksLike)}</strong>.</>}</p>
                    : <button type="button" onClick={hint}>{lines.length ? 'Start over with a hint' : 'Hint'} (pays ${HINT_PAY})</button>}
                </>}
            </div>
          </div>
          {error && <p className="error" role="alert">{error}</p>}

          <section className="departures" aria-label="Your bags">
            <h2><span aria-hidden="true">🛫</span> Departures</h2>
            <ol>{items.map((it, i) => {
              const r = results[i], now = !r && i === round && phase !== 'over'
              return <li key={it.name}><button type="button" disabled={!r} aria-pressed={i === viewing} onClick={() => setViewing(i)}>
                <span className="thumb">{r ? <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true"><Lines strokes={r.item.doodle} /><Lines strokes={r.lines} className="fresh" /></svg> : `0${i + 1}`}</span>
                <span>{r || now ? plain(it.name) : '·····'}</span>
                <span>{r?.pay ? `as ${plain(r.checks.at(-1)!.name)}` : ''}</span>
                <span key={r ? 'done' : now ? 'now' : 'later'} className={`remark ${r ? (r.pay ? 'made' : 'lost') : now ? 'now' : ''}`}>{r ? (r.pay ? `Cleared $${r.pay}` : 'Busted') : now ? 'At security' : 'Waiting'}</span>
              </button></li>
            })}</ol>
          </section>
        </div>

        <aside aria-label="How it's thinking">
          <div className="aside-head"><h2>How it's thinking</h2>{shown && <span className="about-doodle">about your <strong>{plain(shown.item.name)}</strong></span>}</div>
          <Thinking look={shown?.look ?? look} checks={shown?.checks ?? checks} first={!shown && !results.length && !lines.length} />
        </aside>
      </div>
      <ModelCard model="doodles" game="smuggler">
        <strong>Here,</strong> it plays the guard and names everything it sees. It was never taught to say “I don't know”, which is why it can be fooled so easily. Ordinary code keeps the banned list, measures your ink and writes what the guard says. The items are real people's doodles from Google's <a href="https://github.com/googlecreativelab/quickdraw-dataset" target="_blank" rel="noreferrer">Quick, Draw! collection</a> (CC BY 4.0).
      </ModelCard>
    </main>
  )
}
