import { Demo, fromLetters, Meter, Scene } from '../../shared/Demo.tsx'
import { FLAGS, type PartKind } from './flags.ts'
import { FlagSvg } from './FlagSvg.tsx'
import { VectorStrip } from '../../shared/VectorStrip.tsx'
import { THRESHOLD, type Step } from './read.ts'

/** Playback stages for one phrase. Phrases settled by rules skip from 0 to 4. */
export const LAST_STAGE = 4
export const nextStage = (step: Step, stage: number) => (stage === 0 && !step.modelInput ? LAST_STAGE : stage + 1)

const TAG_NAMES = { color: 'color', number: 'number', position: 'place', negation: 'not', model: 'for MiniLM', skip: '' }

interface Props { steps: Step[]; index: number; stage: number; ms: number; onPick: (i: number) => void }

const BANANA_MOON = fromLetters('KMQNIOTHOOPBODRTMPHGIOIMMYMPNCHRLOHMKFNHFNQFKPSDXHRJFQMECKVNNMSMUPAGSGILLSCPWNJOOJHJQLNPMQKPSQCEHBFYQYMFQEPJVXNJIPGJHNNOREFGHDEMPOWBYMIPQLJMFKTTMLTSCPIGLLKFRRPLNOJEMILRUIJYJPRRSPKJGPTJKLGQQNQMJLLKNBHDVHILXJMJNIMMISKILEJITTDMKDNOXILMASEHTMUPYPJUMVOKFUTMMPMNQFHUOCKQQMEUILOYNSLKKLHRESJLLINOHWQOKVHQORQYUEMFAQIVNVNMHSONMRHMQHMKUSQPNKHQIROQUSJNGQREPNLYHSQNHBKHPIEDQRNNHNWRMOMOOKQNIQHYULIH')
const CLOSEST: [PartKind, number][] = [['crescent', 0.65], ['circle', 0.59], ['star', 0.33]]
const Example = () => (
  <Demo>
    <Scene n={0} caption="You describe a part of the flag."><span className="say">a banana moon</span></Scene>
    <Scene n={1} caption="MiniLM turns the meaning into 384 numbers."><VectorStrip vector={BANANA_MOON} /></Scene>
    <Scene n={2} caption="The closest shape wins.">
      <div className="shapes">{CLOSEST.map(([kind, score], i) => (
        <div key={kind} className={i ? '' : 'pick'}><FlagSvg label={kind} spec={{ layout: 'solid', colors: ['blue'], parts: [{ kind, color: 'white', pos: 'center' }] }} /><Meter value={score} />{score.toFixed(2)}</div>
      ))}</div>
    </Scene>
    <Scene n={3} caption="Say it's red too, and the drawing matches a real flag.">
      <div className="match"><FlagSvg label="The AI's drawing" spec={{ layout: 'solid', colors: ['red'], parts: [{ kind: 'crescent' }] }} /><b>→</b><FlagSvg label="Turkey" spec={FLAGS.find((f) => f.name === 'Turkey')!} /><strong>Turkey!</strong></div>
    </Scene>
  </Demo>
)

export function Thinking({ steps, index, stage, ms, onPick }: Props) {
  const step = steps[index]
  if (!step) return <Example />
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
