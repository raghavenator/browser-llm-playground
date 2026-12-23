import { useEffect, useRef } from 'react'
import { THRESHOLD, type Step } from './read.ts'

/** Playback stages for one phrase. Phrases settled by rules skip from 0 to 4. */
export const LAST_STAGE = 4
export const nextStage = (step: Step, stage: number) => (stage === 0 && !step.modelInput ? LAST_STAGE : stage + 1)

const TAG_NAMES = { color: 'color', number: 'number', position: 'place', negation: 'not', model: 'for MiniLM', skip: '' }

function VectorStrip({ vector }: { vector: number[] }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    ctx.clearRect(0, 0, 64, 6)
    vector.forEach((v, i) => {
      ctx.fillStyle = v > 0 ? `rgba(31,74,168,${Math.min(1, v * 9)})` : `rgba(214,98,28,${Math.min(1, -v * 9)})`
      ctx.fillRect(i % 64, Math.floor(i / 64), 1, 1)
    })
  }, [vector])
  return <canvas ref={ref} width={64} height={6} className="vector" role="img" aria-label="384 numbers, blue for positive and orange for negative" />
}

interface Props { steps: Step[]; index: number; stage: number; ms: number; onPick: (i: number) => void }

export function Thinking({ steps, index, stage, ms, onPick }: Props) {
  const step = steps[index]
  if (!step) return (
    <div className="empty">
      <p>Send a description and you'll see each phrase being read here.</p>
      <ol>
        <li>Code splits your message into phrases and spots colors, numbers and places.</li>
        <li>MiniLM turns the remaining words into 384 numbers that stand for their meaning.</li>
        <li>Those numbers are compared with flag parts the game knows, such as “crescent moon”.</li>
        <li>The closest match is drawn, and the drawing is compared with 56 real flags.</li>
      </ol>
    </div>
  )
  return (
    <>
      <div className="phrases" role="group" aria-label="Phrases in your message">
        {steps.map((s, i) => (
          <button key={i} aria-pressed={i === index} className={i < index || (i === index && stage === LAST_STAGE) ? 'done' : ''} onClick={() => onPick(i)}>{s.phrase}</button>
        ))}
      </div>

      <section>
        <h3>1. Sort the words <small>code</small></h3>
        <p className="words">{step.words.map((w, i) => <span key={i} className={`word ${w.tag}`}>{w.text}{TAG_NAMES[w.tag] && <i>{TAG_NAMES[w.tag]}</i>}</span>)}</p>
      </section>

      {step.modelInput ? <>
        {stage >= 1 && <section>
          <h3>2. Split into word pieces <small>MiniLM</small></h3>
          <p className="tokens">{step.tokens.map((t, i) => <code key={i}>{t}</code>)}</p>
        </section>}
        {stage >= 2 && <section>
          <h3>3. Turn meaning into 384 numbers <small>MiniLM</small></h3>
          <VectorStrip vector={step.vector} />
          <p className="note">Each square is one number: blue is positive, orange is negative. {ms > 0 && <>The whole message took {ms < 1 ? 'under 1' : Math.round(ms)} ms. Playback is slowed down so you can follow it.</>}</p>
        </section>}
        {stage >= 3 && <section>
          <h3>4. Find the closest meaning <small>MiniLM</small></h3>
          <ul className="bars">
            {step.matches.map((m, i) => (
              <li key={m.id} className={i === 0 && step.accepted ? 'best' : ''}>
                <span>{m.label}<small>like “{m.example}”</small></span>
                <div className="bar"><b style={{ width: `${Math.max(0, m.score) * 100}%` }} /><em style={{ left: `${THRESHOLD * 100}%` }} /></div>
                <data value={m.score}>{m.score.toFixed(2)}</data>
              </li>
            ))}
          </ul>
          <p className="note">1.00 means the same meaning. Below the line at {THRESHOLD}, the match is ignored.</p>
        </section>}
      </> : stage >= LAST_STAGE && <p className="note">MiniLM wasn't needed here: every word was a color, number, place or filler.</p>}

      {stage >= LAST_STAGE && <section className={`effect ${step.decidedBy}`}>
        <h3>{step.modelInput ? 5 : 2}. Draw <small>code</small></h3>
        <p>{step.effect[0].toUpperCase() + step.effect.slice(1)}.</p>
      </section>}
    </>
  )
}
