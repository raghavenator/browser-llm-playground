import { useState } from 'react'

/** Milliseconds between playback steps. */
export const SPEEDS = { Slow: 1100, Normal: 450, Instant: 0 }
export type Speed = keyof typeof SPEEDS

export const useSpeed = () => useState<Speed>(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'Instant' : 'Normal'))

export function SpeedPicker({ speed, onChange }: { speed: Speed; onChange: (s: Speed) => void }) {
  return (
    <div className="segments small" role="group" aria-label="Playback speed">
      {(Object.keys(SPEEDS) as Speed[]).map((s) => <button key={s} aria-pressed={s === speed} onClick={() => onChange(s)}>{s}</button>)}
    </div>
  )
}
