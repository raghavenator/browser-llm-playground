import { Demo, Meter, Scene } from '../../shared/Demo.tsx'
import { useEffect, useRef } from 'react'
import { GRID, toPixels, type Stroke } from '../../llm/pixels.ts'
import { SURE, type Look } from './rules.ts'

function PixelView({ pixels }: { pixels: Float32Array }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!, image = ctx.createImageData(GRID, GRID)
    pixels.forEach((v, i) => image.data.set([v * 255, v * 255, v * 255, 255], i * 4))
    ctx.putImageData(image, 0, 0)
  }, [pixels])
  return <canvas ref={ref} width={GRID} height={GRID} className="pixels" role="img" aria-label="Your doodle as the AI sees it, 28 by 28 squares" />
}

const HEAD: Stroke = Array.from({ length: 25 }, (_, i) => [Math.round(50 + 34 * Math.cos((i * Math.PI) / 12)), Math.round(58 + 30 * Math.sin((i * Math.PI) / 12))])
const EARS: Stroke[] = [[[22, 40], [20, 8], [42, 29]], [[58, 29], [80, 8], [78, 40]]]
const CAT = [{ lines: [HEAD], guess: 'circle', emoji: '⚪', chance: 0.85 }, { lines: [HEAD, ...EARS], guess: 'cat', emoji: '🐱', chance: 0.98 }]
const Example = () => (
  <Demo>
    {CAT.map(({ lines, guess, emoji, chance }, i) => (
      <Scene key={guess} n={i * 2} caption={i ? 'Add ears, and it changes its mind.' : 'Your drawing shrinks to 28 × 28 squares, and it guesses.'}>
        <div className="look"><svg viewBox="8 0 84 96" aria-hidden="true">{lines.map((l, k) => <polyline key={k} points={l.join(' ')} />)}</svg><b>→</b><PixelView pixels={toPixels(lines)} /><b>→</b>
          <div className="guess"><span>{emoji}</span>{guess}<Meter value={chance} />{Math.round(chance * 100)}%</div></div>
      </Scene>
    ))}
    <Scene n={4} caption="It compares every look with the 345 things it knows."><p className="things" aria-hidden="true">🍎🚲🦋🌵🏰🐘🎸🏠🔑🌙🐧🍕🚀⭐</p></Scene>
  </Demo>
)

export function Thinking({ look, word }: { look?: Look; word: string }) {
  if (!look) return <Example />
  return (
    <>
      <section>
        <h3>1. Shrink it to 28 × 28 squares <small>code</small></h3>
        <div className="sees">
          <PixelView pixels={look.pixels} />
          <p className="note">This is all the AI sees: 784 numbers, from 0 for empty to 1 for chalk. It never sees your colors, or the word you were given.</p>
        </div>
      </section>
      <section>
        <h3>2. Compare it with 345 things <small>doodle model</small></h3>
        <ul className="bars compact">
          {look.top.map((t, i) => (
            <li key={i} className={t.name === word ? 'pick' : ''}>
              <span>{t.name}</span>
              <div className="bar"><b style={{ width: `${t.chance * 100}%` }} /><em style={{ left: `${SURE * 100}%` }} /></div>
              <data value={t.chance}>{Math.round(t.chance * 100)}%</data>
            </li>
          ))}
        </ul>
        <p className="note">Your word wins when it's on top and past the line. This look took {Math.max(1, Math.round(look.ms))} ms.</p>
      </section>
      <section>
        <h3>3. Change its mind <small>every guess so far</small></h3>
        <p className="trail">{look.trail.slice(-14).map((t, i) => <span key={i} className={t === word ? 'hit' : ''}>{t}</span>)}</p>
      </section>
    </>
  )
}
