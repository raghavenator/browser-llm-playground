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

export function Thinking({ read, hand, stage }: { read?: Read; hand: Hand; stage: number }) {
  if (!read) return (
    <div className="empty">
      <p>Moji is an AI that does one thing: it reads a message and works out the feeling behind it.</p>
      <ol>
        <li>It splits your message into pieces it knows.</li>
        <li>It scores the message for 28 different feelings.</li>
        <li>We sort those into the seven emojis in this game. The biggest one wins.</li>
      </ol>
      <p className="note">It only sees your words. It has no idea what your cards say, or that you're bluffing.</p>
    </div>
  )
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
