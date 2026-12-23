import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useModel } from '../../llm/useModel.ts'
import { Confetti } from '../../shared/Confetti.tsx'
import { HowTo } from '../../shared/HowTo.tsx'
import { ModelBadge, ModelCard } from '../../shared/ModelCard.tsx'
import { ModelLoader } from '../../shared/ModelLoader.tsx'
import { SpeedPicker, SPEEDS, useSpeed } from '../../shared/Speed.tsx'
import { clueProblem, MAX_CLUES, newBoard, takeTurn, YOURS, type Turn } from './rules.ts'
import { lastStage, PICKS_FROM, Thinking } from './Thinking.tsx'

const WINS = 'clue-master-wins', BEST = 'clue-master-best'
const ROLE_NAMES = { yours: 'Yours', neutral: 'Neutral', trap: 'Trap' }
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function ClueMaster() {
  const { state, load, embed } = useModel()
  const [board, setBoard] = useState(() => newBoard())
  const [turns, setTurns] = useState<Turn[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [clue, setClue] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [stage, setStage] = useState(0)
  const [viewing, setViewing] = useState(0)
  const [wins, setWins] = useState(() => Number(localStorage.getItem(WINS)) || 0)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST)) || 0)
  const [speed, setSpeed] = useSpeed()
  const input = useRef<HTMLInputElement>(null)

  const left = board.filter((c) => c.role === 'yours' && !c.revealed).length
  const trapped = board.some((c) => c.role === 'trap' && c.revealed)
  const outcome = playing ? undefined : left === 0 ? 'won' : trapped || turns.length >= MAX_CLUES ? 'lost' : undefined
  const turn = turns[viewing]
  const latest = playing && stage > PICKS_FROM ? turn.picks[stage - PICKS_FROM - 1].word : undefined

  // Play the finished turn back, turning over one card per step.
  useEffect(() => {
    if (!playing) return
    const reveal = (words: string[]) => setBoard((b) => b.map((c) => (words.includes(c.word) ? { ...c, revealed: true } : c)))
    const finish = () => {
      reveal(turn.picks.map((p) => p.word))
      setStage(lastStage(turn))
      setPlaying(false)
      const cleared = board.every((c) => c.role !== 'yours' || c.revealed || turn.picks.some((p) => p.word === c.word))
      if (cleared) {
        setWins(wins + 1)
        localStorage.setItem(WINS, String(wins + 1))
        if (!best || turns.length < best) { setBest(turns.length); localStorage.setItem(BEST, String(turns.length)) }
      } else input.current?.focus({ preventScroll: true })
    }
    if (!SPEEDS[speed]) return finish()
    const timer = setTimeout(() => {
      if (stage >= lastStage(turn)) return finish()
      if (stage >= PICKS_FROM) reveal([turn.picks[stage - PICKS_FROM].word])
      setStage(stage + 1)
    }, SPEEDS[speed] * (stage >= PICKS_FROM ? 1.6 : 1))
    return () => clearTimeout(timer)
  }, [playing, stage, speed])

  async function send(e: FormEvent) {
    e.preventDefault()
    if (busy || playing || outcome || state.status !== 'ready') return
    if (!selected.length) return setError('First choose the words your clue is for.')
    const problem = clueProblem(clue, board, turns.map((t) => t.clue))
    if (problem) return setError(problem)
    setBusy(true)
    try {
      const next = await takeTurn(clue, selected, board, embed)
      setTurns([...turns, next])
      setViewing(turns.length)
      setSelected([])
      setClue('')
      setError('')
      setStage(0)
      setPlaying(true)
    } catch (err) {
      setError(`The model stopped working: ${err instanceof Error ? err.message : err}. Reload the page to try again.`)
    } finally { setBusy(false) }
  }

  function restart() {
    setPlaying(false)
    setBoard(newBoard())
    setTurns([])
    setViewing(0)
    setSelected([])
    setClue('')
    setError('')
    setStage(0)
  }
  const toggle = (word: string) => {
    setError('')
    setSelected((s) => (s.includes(word) ? s.filter((w) => w !== word) : [...s, word]))
  }

  const lastPick = turns.at(-1)?.picks.at(-1)
  const status = playing ? (latest ? `The AI picks “${latest}”.` : 'The AI is thinking…')
    : outcome === 'won' ? `You won with ${plural(turns.length, 'clue')}!`
    : trapped ? `The AI picked the trap, “${board.find((c) => c.role === 'trap')!.word}”. Game over.`
    : outcome === 'lost' ? `Out of clues, with ${plural(left, 'word')} left.`
    : !lastPick ? `Choose some of your words, then give a clue that links them.`
    : lastPick.role === 'neutral' ? `“${lastPick.word}” wasn't yours, so the turn ended. ${plural(left, 'word')} to go.`
    : `${plural(turns.at(-1)!.picks.length, 'word')} found. ${left} to go.`

  return (
    <main>
      {outcome === 'won' && <Confetti />}
      <header>
        <div className="head-title">
          <h1>Clue Master</h1>
          <ModelBadge model="minilm" />
        </div>
        <div className="head-side">
          <button type="button" disabled={busy} onClick={restart}>↻ New board</button>
          <dl><div><dt>Wins</dt><dd>{wins}</dd></div><div><dt>Fewest clues</dt><dd>{best || '–'}</dd></div></dl>
        </div>
      </header>

      <div className="columns">
        <div className="game">
          <HowTo game="clues">
            <ol>
              <li><strong>Choose some of your words</strong> on the board that have something in common.</li>
              <li><strong>Give one clue word</strong> that links them. The AI picks the words closest to it in meaning.</li>
              <li><strong>Get all {YOURS} of your words found</strong> in {MAX_CLUES} clues. If the AI picks the trap, you lose.</li>
            </ol>
          </HowTo>
          <p className={`status ${outcome ?? ''}`} aria-live="polite">{status}</p>
          <div className="board" role="group" aria-label="Word board">
            {board.map((c) => (
              <button key={c.word} type="button" aria-pressed={selected.includes(c.word)}
                className={`card ${c.role} ${c.revealed ? 'revealed' : ''} ${c.word === latest ? 'latest' : ''}`}
                disabled={c.role !== 'yours' || c.revealed || playing || busy || !!outcome} onClick={() => toggle(c.word)}>
                {c.word}
                <small>{c.revealed ? (c.role === 'yours' ? 'Found' : `${ROLE_NAMES[c.role]}, picked`) : selected.includes(c.word) ? 'Chosen' : ROLE_NAMES[c.role]}</small>
              </button>
            ))}
          </div>

          {outcome ? <button className="primary" autoFocus onClick={restart}>Play again</button>
          : state.status !== 'ready' ? <ModelLoader state={state} load={load} />
          : <form onSubmit={send}>
              <div className="write">
                <input ref={input} value={clue} maxLength={30} autoComplete="off" aria-label="One-word clue"
                  placeholder={selected.length ? `One-word clue for ${selected.join(', ')}` : 'One-word clue'}
                  onChange={(e) => { setClue(e.target.value); setError('') }} />
                <button className="primary" disabled={!clue.trim() || busy || playing}>Give clue{selected.length > 0 && ` for ${selected.length}`}</button>
              </div>
              {error && <p className="error" role="alert">{error}</p>}
              <p className="note">Clue {Math.min(turns.length + (playing ? 0 : 1), MAX_CLUES)} of {MAX_CLUES}. The AI only sees your clue and how many words you chose.</p>
            </form>}

          {turns.length > 0 && <section>
            <h2>Clues so far</h2>
            <ol className="clues">{turns.map((t, i) => (
              <li key={t.clue}><button aria-pressed={i === viewing} disabled={playing} onClick={() => { setViewing(i); setStage(lastStage(t)) }}>
                <strong>{t.clue}</strong> for {t.meant.join(', ')}
                {!(playing && i === viewing) && <small>AI picked {t.picks.map((p) => `${p.word}${p.role === 'yours' ? '' : ` (${p.role})`}`).join(', ')}</small>}
              </button></li>
            ))}</ol>
          </section>}
        </div>

        <aside aria-label="How it's thinking">
          <div className="aside-head"><h2>How it's thinking</h2><SpeedPicker speed={speed} onChange={setSpeed} /></div>
          <Thinking turn={turn} stage={stage} />
        </aside>
      </div>
      <ModelCard model="minilm" game="clues">
        <strong>Here,</strong> it makes every pick by itself, by measuring how close your clue's meaning is to each word on the board. Ordinary code only runs the rules.
      </ModelCard>
    </main>
  )
}
