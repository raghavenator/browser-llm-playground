import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react'
import { useFeeler } from '../../llm/useModel.ts'
import { ModelBadge, ModelCard } from '../../shared/ModelCard.tsx'
import { ModelLoader } from '../../shared/ModelLoader.tsx'
import { SpeedPicker, SPEEDS, useSpeed } from '../../shared/Speed.tsx'
import { deal, HANDS_PER_GAME, join, messageProblem, MOODS, PAYOUTS, readMessage, type Mood, type Read } from './rules.ts'
import { LAST_STAGE, Thinking } from './Thinking.tsx'

const BEST = 'poker-face-best', MOST = HANDS_PER_GAME * PAYOUTS[0]

/** Emojis falling across the page each time it mounts. */
function EmojiRain({ emoji }: { emoji: string }) {
  const [drops] = useState(() => Array.from({ length: 26 }, () => ({ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 0.9}s`, fontSize: `${1.4 + Math.random() * 1.8}rem` })))
  return <div className="rain" aria-hidden="true">{drops.map((style, i) => <i key={i} style={style}>{emoji}</i>)}</div>
}

function PlayingCard({ mood, label, fake }: { mood: Mood; label: string; fake?: boolean }) {
  const { emoji, name } = MOODS[mood]
  return <div className={`pcard ${fake ? 'fake' : ''}`}><i aria-hidden="true">{emoji}</i><i aria-hidden="true">{emoji}</i><span>{label}</span><b aria-hidden="true">{emoji}</b><small>{name}</small></div>
}

/** Something Moji says. The newest line is bigger. */
function Line({ face, words, latest, mood = '' }: { face: string; words: string; latest?: boolean; mood?: string }) {
  return <div className={`line ${latest ? 'latest' : ''}`}><span key={face} className={`moji ${latest ? mood : ''}`} aria-hidden="true">{face}</span><p className={latest ? 'status' : ''}>{words}</p></div>
}

const rank = (chips: number) => chips >= MOST ? '👑 Perfect poker face!' : chips >= MOST * 0.7 ? '😎 Cool as ice.' : chips >= MOST * 0.4 ? '😏 Not bad. I nearly had you.' : '🫣 Your face is an open book.'

export function PokerFace() {
  const { state, load, feeler } = useFeeler()
  const [hands, setHands] = useState(() => deal())
  const [won, setWon] = useState<number[]>([]) // chips from each finished hand
  const [round, setRound] = useState(0)
  const [reads, setReads] = useState<Read[]>([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [stage, setStage] = useState(0)
  const [viewing, setViewing] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST)) || 0)
  const [showHow, setShowHow] = useState(() => !localStorage.getItem(BEST)) // open for new players until their first message
  const [speed, setSpeed] = useSpeed()
  const input = useRef<HTMLTextAreaElement>(null)
  const game = useRef(0) // readings for an abandoned game are ignored

  const over = round >= HANDS_PER_GAME
  const hand = hands[Math.min(round, HANDS_PER_GAME - 1)]
  const chips = won.reduce((a, b) => a + b, 0)
  const done = won.length > round // this hand is settled
  const last = playing ? undefined : reads.at(-1)
  const tries = reads.length - (playing ? 1 : 0)
  const fake = MOODS[hand.fake], feel = MOODS[hand.feel]

  useEffect(() => {
    if (!playing) return
    const finish = () => {
      setStage(LAST_STAGE)
      setPlaying(false)
      const fooled = reads.at(-1)!.outcome === 'fooled'
      if (!fooled && reads.length < PAYOUTS.length) return
      const total = [...won, fooled ? PAYOUTS[reads.length - 1] : 0]
      setWon(total)
      const sum = total.reduce((a, b) => a + b)
      if (total.length === HANDS_PER_GAME && (sum > best || !localStorage.getItem(BEST))) { setBest(Math.max(sum, best)); localStorage.setItem(BEST, String(Math.max(sum, best))) }
    }
    if (!SPEEDS[speed]) return finish()
    const timer = setTimeout(() => (stage + 1 >= LAST_STAGE ? finish() : setStage(stage + 1)), SPEEDS[speed] * 1.6)
    return () => clearTimeout(timer)
  }, [playing, stage, speed])
  useEffect(() => { if (!playing && reads.length && !done) input.current?.focus({ preventScroll: true }) }, [playing])

  async function send(e?: FormEvent) {
    e?.preventDefault()
    const said = text.trim()
    if (!said || busy || playing || done || state.status !== 'ready') return
    const problem = messageProblem(said, hand) ?? (reads.some((r) => r.text === said) ? 'You already tried that one.' : undefined)
    if (problem) return setError(problem)
    const mine = game.current
    setBusy(true)
    setError('')
    try {
      const read = await readMessage(said, hand, feeler)
      if (mine !== game.current) return
      setReads([...reads, read])
      setShowHow(false)
      setViewing(reads.length)
      setText('')
      setStage(0)
      setPlaying(true)
    } catch (err) {
      if (mine === game.current) setError(`The model stopped working: ${err instanceof Error ? err.message : err}. Reload the page to try again.`)
    } finally { if (mine === game.current) setBusy(false) }
  }

  function clear() {
    game.current++
    setReads([])
    setText('')
    setError('')
    setBusy(false)
    setPlaying(false)
    setStage(0)
    setViewing(0)
  }
  function nextHand() { clear(); setRound(round + 1) }
  function restart() { clear(); setHands(deal(hands)); setWon([]); setRound(0) }
  function start(line: string) {
    setText(line)
    setError('')
    const box = input.current
    box?.focus()
    requestAnimationFrame(() => box?.setSelectionRange(line.length, line.length))
  }

  /** Moji's face and words after a bluff. */
  function reply(read: Read, i: number): [face: string, words: string] {
    const seen = MOODS[read.top]
    if (read.outcome === 'fooled') return [seen.emoji, `You're so ${fake.name.toLowerCase()}! I totally believe you. Take ${PAYOUTS[i]} chips.`]
    if (i === PAYOUTS.length - 1) return ['😏', `I win this hand! You could have fooled me with “${hand.example}”`]
    if (read.outcome === 'caught') return ['😏', `Ha! You're ${feel.name.toLowerCase()} ${feel.emoji}. It's written all over your face.`]
    if (read.outcome === 'flat') return ['😐', 'I feel nothing. Give me some drama!']
    return ['🤨', `I'm getting ${seen.name.toLowerCase()} ${seen.emoji}. Is that what you wanted?`]
  }
  const talk = useRef<HTMLDivElement>(null)
  // A new hand starts back at the top of the table.
  useEffect(() => { if (round) talk.current?.parentElement?.scrollIntoView({ block: 'start', behavior: 'smooth' }) }, [round])
  // Keep the newest line and the message box in view as the conversation grows.
  useEffect(() => { if (reads.length) talk.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [reads.length, playing])

  return (
    <main>
      {last?.outcome === 'fooled' && !over && <EmojiRain emoji={fake.emoji} />}
      <header>
        <div>
          <h1>Poker Face</h1>
          <p>Hide how you really feel. Write a message that fools an AI into feeling a different emoji.</p>
          <ModelBadge model="feeler" />
        </div>
        <div className="head-side">
          <button type="button" onClick={restart}>↻ New game</button>
          <dl><div><dt>Chips</dt><dd>{chips}</dd></div><div><dt>Best</dt><dd>{best || '–'}</dd></div></dl>
        </div>
      </header>

      <div className="columns">
        <div className="game">
          <details className="how" open={showHow} onToggle={(e) => setShowHow(e.currentTarget.open)}>
            <summary>How to play</summary>
            <ol>
              <li><strong>Look at your cards.</strong> One is how you really feel. The gold one is the mood to fake.</li>
              <li><strong>Write a message</strong> about the story that sounds like the gold card.</li>
              <li><strong>Fool Moji</strong> to win chips. You get {PAYOUTS.length} tries, worth {PAYOUTS.join(', ')}.</li>
            </ol>
            <div className="example">
              <p>To fake 😍 about an itchy sweater:</p>
              <ul>
                <li className="yes">“What a stunning sweater, you are so talented.” <small>Shows the feeling.</small></li>
                <li className="nope">“I love this sweater.” <small>Naming a feeling is banned, and so are emojis.</small></li>
              </ul>
            </div>
          </details>

          <div className="felt">
            {!over && <>
              <div className="tale" key={hand.id}><span aria-hidden="true">{hand.emoji}</span><div><p>{hand.story}</p><h2>So, how do you feel about the {hand.thing}?</h2></div></div>
              <div className="deal" key={`${game.current}-${round}`}>
                <PlayingCard mood={hand.feel} label="You feel" />
                <p className="arrow"><b aria-hidden="true">➜</b>but fake it</p>
                <PlayingCard mood={hand.fake} label="Look" fake />
              </div>
              <div className="pot" role="img" aria-label={done ? `This hand paid ${won[round]} chips` : `This try is worth ${PAYOUTS[tries]} chips`}>
                {PAYOUTS.map((p, i) => <span key={p} className={`chip ${done ? (won[round] === p ? 'won' : 'gone') : i < tries ? 'gone' : ''}`}>{p}</span>)}
                <span>{done ? `You won ${won[round]} chips.` : `Try ${tries + 1} of ${PAYOUTS.length}, worth ${PAYOUTS[tries]} chips`}</span>
              </div>
            </>}
            <div className="talk" ref={talk} role="log" aria-label="Your conversation with Moji">
              {over ? <Line face={rank(chips).split(' ')[0]} words={`${chips} of ${MOST} chips. ${rank(chips).slice(rank(chips).indexOf(' ') + 1)}`} latest />
              : <Line face="😎" words="Go on, tell me. I can read anyone." latest={!reads.length} />}
              {!over && reads.map((read, i) => {
                const reading = playing && i === reads.length - 1
                const [face, words] = reading ? ['🤔', 'Hmm, let me read you…'] : reply(read, i)
                return <Fragment key={i}>
                  <div className="line you">
                    <button type="button" className="said" aria-pressed={i === viewing} disabled={playing} title="See how Moji read this" onClick={() => { setViewing(i); setStage(LAST_STAGE) }}>{read.text}</button>
                    <span aria-hidden="true">{feel.emoji}</span>
                  </div>
                  <Line face={face} words={words} latest={i === reads.length - 1} mood={reading ? 'reading' : read.outcome} />
                </Fragment>
              })}
              {over ? <button className="primary" autoFocus onClick={restart}>Deal me in again</button>
              : done ? <button className="primary" autoFocus onClick={nextHand}>{round + 1 < HANDS_PER_GAME ? 'Next hand' : 'Cash out'}</button>
              : state.status !== 'ready' ? <ModelLoader state={state} load={load} size={38} />
              : !playing && <form onSubmit={send}>
                <div className="write">
                  <textarea ref={input} rows={1} value={text} maxLength={160} aria-label="Your message" placeholder={`Sound ${fake.name.toLowerCase()} ${fake.emoji} about the ${hand.thing}…`}
                    onChange={(e) => { setText(e.target.value); setError('') }}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send() } }} />
                  <button className="primary" disabled={!text.trim() || busy || playing}>Bluff</button>
                </div>
                {error && <p className="error" role="alert">{error}</p>}
                <div className="starters"><span>Start with:</span>{fake.starters.map(([opening]) => <button key={opening} type="button" disabled={busy || playing} onClick={() => start(join(opening, '…').replace(/ ?…$/, ' '))}>{fake.emoji} {opening}…</button>)}</div>
                <p className="note">Mention the word “{hand.thing}”. Don't name a feeling, and no emojis.</p>
              </form>}
            </div>
          </div>

          <ol className="score" aria-label="Chips from each hand">{hands.map((h, i) => (
            <li key={h.id} className={i === round ? 'now' : ''}><b aria-hidden="true">{i < won.length ? (won[i] ? MOODS[h.fake].emoji : MOODS[h.feel].emoji) : '🂠'}</b>{i < won.length ? won[i] : `Hand ${i + 1}`}</li>
          ))}</ol>
        </div>

        <aside aria-label="How it's thinking">
          <div className="aside-head"><h2>How it's thinking</h2><SpeedPicker speed={speed} onChange={setSpeed} /></div>
          <Thinking read={reads[viewing]} hand={hand} stage={stage} />
        </aside>
      </div>
      <ModelCard model="feeler" game="poker">
        <strong>Here,</strong> it does all the mind reading. Ordinary code deals the cards, groups the 28 feelings into seven emojis and picks what Moji says. It can be wrong: it knows feelings only from written words, and it misses sarcasm.
      </ModelCard>
    </main>
  )
}
