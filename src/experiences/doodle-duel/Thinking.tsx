import { useEffect, useRef } from 'react'
import { GRID } from '../../llm/pixels.ts'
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

export function Thinking({ look, word }: { look?: Look; word: string }) {
  if (!look) return (
    <div className="empty">
      <p>Start drawing and you'll see what the AI sees, live.</p>
      <ol>
        <li>Your doodle is shrunk to a grid of just 28 by 28 squares.</li>
        <li>The AI looks for lines, curves and corners, then how they fit together.</li>
        <li>It gives each of the 345 things it knows a chance of being your doodle.</li>
        <li>It looks again as you draw, so every line can change its mind.</li>
      </ol>
    </div>
  )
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
