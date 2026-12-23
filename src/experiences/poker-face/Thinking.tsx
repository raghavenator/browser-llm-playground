import { Demo, Scene } from '../../shared/Demo.tsx'
import type { Hand } from './hands.ts'
import { MOOD_LIST, MOODS, SURE, type Read } from './rules.ts'

/** Pieces, feelings, moods, tells. */
export const LAST_STAGE = 4
const FEELINGS: Record<string, string> = {
  admiration: '🤩', amusement: '😂', anger: '😡', annoyance: '😒', approval: '👍', caring: '🤗', confusion: '😕', curiosity: '🧐', desire: '🤤', disappointment: '😞', disapproval: '👎', disgust: '🤢', embarrassment: '😳', excitement: '🥳',
  fear: '😱', gratitude: '🙏', grief: '💔', joy: '😄', love: '😍', nervousness: '😬', optimism: '🤞', pride: '😤', realization: '💡', relief: '😮‍💨', remorse: '😔', sadness: '😭', surprise: '😲', neutral: '😐',
}
const percent = (n: number) => `${Math.round(n * 100)}%`

function verdict({ outcome, top, moods }: Read, { feel, fake }: Hand) {
  const seen = `${MOODS[top].emoji} ${MOODS[top].name.toLowerCase()}`
  if (outcome === 'fooled') return `It felt ${seen} at ${percent(moods[top])}, just as you wanted. It never knew about ${MOODS[feel].emoji}.`
  if (outcome === 'caught') return `It felt ${seen}, your real mood. The brightest words above gave you away.`
  if (outcome === 'flat') return `Its strongest mood was only ${percent(moods[top])}, and it needs ${percent(SURE)} to believe you. Be more dramatic.`
  return `It felt ${seen}. Swap the brightest words above for something more ${MOODS[fake].emoji}.`
}

/** What the model feels in "What a stunning sweater!". */
const STUNNING: [string, number][] = [['admiration', 0.99], ['excitement', 0.01], ['approval', 0.01], ['joy', 0.01]]
const Example = () => (
  <Demo>
    <Scene n={0} caption="It splits your message into pieces."><p className="tokens">{['What', 'a', 'stunning', 'sweater', '!'].map((p) => <code key={p}>{p}</code>)}</p></Scene>
    <Scene n={1} caption="It scores 28 feelings.">
      <ul className="feels">{STUNNING.map(([name, chance]) => <li key={name}><b style={{ fontSize: `${1.3 + chance * 2.4}rem` }}>{FEELINGS[name]}</b>{name}<br />{percent(chance)}</li>)}<li><b>…</b>24 more</li></ul>
    </Scene>
    <Scene n={2} caption="The strongest becomes Moji's emoji."><p className="faces" aria-hidden="true"><span>😎</span><b>→</b><span>🤔</span><b>→</b><span className="grand">😍</span></p></Scene>
    <Scene n={3} caption="It never sees your cards."><p className="faces" aria-hidden="true"><span>🙈</span><span className="back">🂠</span></p></Scene>
  </Demo>
)

export function Thinking({ read, hand, stage }: { read?: Read; hand: Hand; stage: number }) {
  if (!read) return <Example />
  const strongest = Math.max(...read.words.map((w) => w.pull), 0.5)
  return (
    <>
      <section>
        <h3>1. Split your message <small>tokenizer</small></h3>
        <p className="tokens">{read.pieces.map((p, i) => <code key={i}>{p}</code>)}</p>
      </section>
      {stage >= 1 && <section>
        <h3>2. Feel 28 feelings <small>emotion model</small></h3>
        <ul className="bars">{read.feelings.slice(0, 5).map(([name, chance], i) => (
          <li key={name} className={i ? '' : 'pick'}><span>{FEELINGS[name]} {name}</span><div className="bar"><b style={{ width: percent(chance) }} /></div><data value={chance}>{percent(chance)}</data></li>
        ))}</ul>
        <p className="note">The top 5 of 28. Reading your message {read.words.length + 1} times took {Math.round(read.ms)} ms.</p>
      </section>}
      {stage >= 2 && <section>
        <h3>3. Pick one emoji <small>code</small></h3>
        <ul className="moods">{MOOD_LIST.map((m) => (
          <li key={m} className={m === read.top ? 'biggest' : ''} aria-label={`${MOODS[m].name}: ${percent(read.moods[m])}`}><b style={{ fontSize: `${0.9 + read.moods[m] * 2.4}rem` }}>{MOODS[m].emoji}</b>{percent(read.moods[m])}</li>
        ))}</ul>
      </section>}
      {stage >= 3 && <section>
        <h3>4. Find the tells <small>emotion model</small></h3>
        <p className="pulls">{read.words.map(({ word, pull }, i) => <span key={i} style={{ '--pull': pull / strongest } as React.CSSProperties}>{word}</span>)}</p>
        <p className="note">Brighter words did more to make it feel {MOODS[read.top].emoji}. We find them by hiding one word at a time and reading again.</p>
      </section>}
      {stage >= 3 && <section className={`effect ${read.outcome === 'fooled' ? '' : 'nobody'}`}><p>{verdict(read, hand)}</p></section>}
    </>
  )
}
