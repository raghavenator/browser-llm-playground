import { toPixels, type Stroke } from '../../llm/pixels.ts'
import { Demo, Meter, Scene } from '../../shared/Demo.tsx'
import { PixelView } from '../../shared/PixelView.tsx'
import { ITEMS } from './items.ts'
import { BANNED, SURE, type Check, type Look } from './rules.ts'

const percent = (n: number) => `${Math.round(n * 100)}%`
export const Lines = ({ strokes, className }: { strokes: Stroke[]; className?: string }) => <g className={className}>{strokes.map((l, i) => <polyline key={i} points={(l.length > 1 ? l : [l[0], l[0]]).map((p) => p.join()).join(' ')} />)}</g>

const SNAKE = ITEMS.find((i) => i.name === 'snake')!
const Example = () => (
  <Demo>
    {[{ extra: [] as Stroke[], name: 'snake', emoji: '🐍', chance: 0.99, caption: 'The guard shrinks the picture to 28 × 28 squares and names it.' }, { extra: [SNAKE.hint.line], name: 'teapot', emoji: '🫖', chance: 0.94, caption: 'One circle later, it\'s sure that\'s a teapot.' }].map(({ extra, name, emoji, chance, caption }, i) => (
      <Scene key={name} n={i * 2} caption={caption}>
        <div className="look"><svg viewBox="50 30 300 240" aria-hidden="true"><Lines strokes={SNAKE.doodle} /><Lines strokes={extra} className="fresh" /></svg><b>→</b><PixelView pixels={toPixels([...SNAKE.doodle, ...extra])} /><b>→</b>
          <div className="guess"><span>{emoji}</span>{name}<Meter value={chance} />{percent(chance)}</div></div>
      </Scene>
    ))}
    <Scene n={4} caption="It only knows 345 things, so everything has to be one of them."><p className="things" aria-hidden="true">🫖🔑🚜🐑🏰🍦🎈🍄🚽🍍🐋💻🪭🔦</p></Scene>
  </Demo>
)
const RULINGS = { cleared: 'let through', spotted: 'spotted', worse: 'also banned', puzzled: 'not sure enough' }

export function Thinking({ look, checks, first }: { look?: Look; checks: Check[]; /** Nothing drawn yet this trip, so there's room for the example. */ first: boolean }) {
  if (!look || first) return <Example />
  return (
    <>
      <section>
        <h3>1. Shrink it to 28 × 28 squares <small>code</small></h3>
        <div className="sees"><PixelView pixels={look.pixels} /><p className="note">This is all the guard sees. It can't tell your lines from the ones that were already there.</p></div>
      </section>
      <section>
        <h3>2. Name it <small>doodle model</small></h3>
        <ul className="bars compact suspects">{look.top.map((t) => (
          <li key={t.name} className={BANNED.has(t.name) ? 'banned' : ''}>
            <span>{t.name}{BANNED.has(t.name) && <small>banned</small>}</span>
            <div className="bar"><b style={{ width: percent(t.chance) }} /><em style={{ left: percent(SURE) }} /></div>
            <data value={t.chance}>{percent(t.chance)}</data>
          </li>
        ))}</ul>
        <p className="note">To get through, something harmless has to be on top and past the line. This look took {Math.max(1, Math.round(look.ms))} ms.</p>
      </section>
      {checks.length > 0 && <section>
        <h3>3. Check after each line <small>code</small></h3>
        <ol className="checks">{checks.map((c, i) => <li key={i} className={c.ruling}><b>Line {i + 1}</b> {c.name} {percent(c.chance)} <small>{RULINGS[c.ruling]}</small></li>)}</ol>
      </section>}
    </>
  )
}
