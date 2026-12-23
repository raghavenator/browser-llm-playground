import { useState, type ReactNode } from 'react'

/** A fold-away "How to play". Closed until the player opens it, then it stays as they left it, even after a reload. */
export function HowTo({ game, children }: { game: string; children: ReactNode }) {
  const key = `${game}-how-open`
  const [open, setOpen] = useState(() => localStorage.getItem(key) === '1')
  const toggle = (now: boolean) => {
    setOpen(now)
    if (now) localStorage.setItem(key, '1')
    else localStorage.removeItem(key)
  }
  return (
    <details className="how" open={open} onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>How to play</summary>
      {children}
    </details>
  )
}
