import { useState } from 'react'

const COLORS = ['#e8364f', '#ffc42e', '#25a86b', '#2f7fe6', '#a259e6', '#ff8a3d']

/** A burst of confetti each time it mounts. Hidden when reduced motion is on. */
export function Confetti({ pieces = 60 }: { pieces?: number }) {
  const [bits] = useState(() => Array.from({ length: pieces }, (_, i) => ({
    left: `${Math.random() * 100}%`, background: COLORS[i % COLORS.length],
    animationDelay: `${Math.random() * 0.5}s`, animationDuration: `${1.8 + Math.random() * 1.4}s`,
    '--turn': `${Math.random() * 1080 - 540}deg`, '--drift': `${Math.random() * 160 - 80}px`,
  })))
  return <div className="confetti" aria-hidden="true">{bits.map((style, i) => <i key={i} style={style} />)}</div>
}
