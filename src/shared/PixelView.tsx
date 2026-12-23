import { useEffect, useRef } from 'react'
import { GRID } from '../llm/pixels.ts'

/** A doodle as the model sees it. */
export function PixelView({ pixels }: { pixels: Float32Array }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!, image = ctx.createImageData(GRID, GRID)
    pixels.forEach((v, i) => image.data.set([v * 255, v * 255, v * 255, 255], i * 4))
    ctx.putImageData(image, 0, 0)
  }, [pixels])
  return <canvas ref={ref} width={GRID} height={GRID} className="pixels" role="img" aria-label="The doodle as the AI sees it, 28 by 28 squares" />
}
