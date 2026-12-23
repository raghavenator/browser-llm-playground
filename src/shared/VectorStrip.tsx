import { useEffect, useRef } from 'react'

export function VectorStrip({ vector }: { vector: number[] }) {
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
