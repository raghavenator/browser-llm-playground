import { Demo, Scene } from '../../shared/Demo.tsx'
import { TEMPERATURES, VOCABULARY, type Temperature } from '../../llm/temperature.ts'
import type { Question } from '../../llm/writer.ts'
import { isSame, type Round } from './rules.ts'

/** Stages after a guess: odds, then the AI's pick. */
export const LAST_STAGE = 2
const PIECES_SHOWN = 24

export const percent = (p: number) => (p >= 0.1 ? `${Math.round(p * 100)}%` : p >= 0.001 ? `${(p * 100).toFixed(1)}%` : 'under 0.1%')
const ABOUT: Record<Temperature, string> = {
  Low: 'Low temperature pushes the odds toward the favorite, so stories are safe and repetitive.',
  Medium: 'Medium temperature stays close to the odds the AI learned.',
  High: 'High temperature evens out the odds, so long shots win more often and stories get strange.',
}

/** What the story writer really expects after "The cat sat on the porch and looked outside. The", in order. */
const WHEEL: [string, number][] = [['sun', 69], ['sky', 16], ['cat', 7], ['others', 8]]
const Example = () => (
  <Demo>
    <Scene n={0} caption="It reads the story so far."><p className="tale-so-far">The cat sat on the porch and looked outside. The <u>&nbsp;?&nbsp;</u></p></Scene>
    <Scene n={1} caption={`It gives each of its ${VOCABULARY.toLocaleString('en')} word pieces a chance.`}>
      <div className="odds-wheel"><i aria-hidden="true" /><ul>{WHEEL.map(([word, chance]) => <li key={word}><strong>{word}</strong> {chance}%</li>)}</ul></div>
    </Scene>
    <Scene n={2} caption="It spins the wheel, adds the word, and starts again."><p className="tale-so-far">…outside. The <mark>sun</mark> <b aria-hidden="true">↻</b></p></Scene>
  </Demo>
)

export function Thinking({ question, round, stage, temperature, first }: { /** No guess yet, so there's room for the example. */ first: boolean; question?: Question; round?: Round; stage: number; temperature: Temperature }) {
  if (!question) return <Example />
  const picked = round && stage >= LAST_STAGE ? round.picked : undefined
  // Always show the guess and the pick, even when they are far down the list.
  const shown = round?.options.filter((o, i) => i < 8 || isSame(o, round.guess) || (picked && isSame(o, picked))) ?? []
  const rest = Math.max(0, 1 - shown.reduce((s, o) => s + o.odds[temperature], 0))
  return (
    <>
      <section>
        <h3>1. Read the story as {question.pieces.length} word pieces <small>tokenizer</small></h3>
        <p className="tokens">
          {question.pieces.length > PIECES_SHOWN && <span>…</span>}
          {question.pieces.slice(-PIECES_SHOWN).map((p, i) => <code key={i}>{p === '<0x0A>' ? '↵' : p.replace('▁', '') || '␣'}</code>)}
        </p>
      </section>
      {!round && <p className="note">The AI has worked out its odds for the next word. Guess to see them.</p>}
      {!round && first && <Example />}
      {round && stage >= 1 && <section>
        <h3>2. Give every possible next word a chance <small>story model</small></h3>
        <ul className="bars compact odds">
          {shown.map((o) => {
            const yours = isSame(o, round.guess), its = picked && isSame(o, picked)
            return (
              <li key={o.word} className={its ? 'pick' : ''}>
                <span>{o.word}{(yours || its) && <small>{[yours && 'your guess', its && "AI's pick"].filter(Boolean).join(', ')}</small>}</span>
                <div className="bar"><b style={{ width: `${o.odds[temperature] * 100}%` }} /></div>
                <data value={o.odds[temperature]}>{percent(o.odds[temperature])}</data>
              </li>
            )
          })}
          <li className="rest"><span>Everything else</span><div className="bar"><b style={{ width: `${rest * 100}%` }} /></div><data value={rest}>{percent(rest)}</data></li>
        </ul>
        <p className="note">{ABOUT[temperature]} Change it to see these bars move.</p>
      </section>}
      {picked && round && <section className="effect">
        <h3>3. Pick one at random <small>code</small></h3>
        <p>“{picked.word}” had odds of {percent(picked.odds[round.temperature])} at {round.temperature.toLowerCase()} temperature ({TEMPERATURES[round.temperature]}).{' '}
          {isSame(picked, round.options[0]) ? 'It was the favorite.' : `The favorite was “${round.options[0].word}”, but the favorite doesn't always win.`}{' '}
          {isSame(picked, round.guess) ? 'It matches your word.' : `The story carries on with your word, “${round.guess.word}”, so the AI has to work with it.`}</p>
      </section>}
    </>
  )
}
