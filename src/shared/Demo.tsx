import type { CSSProperties, ReactNode } from 'react'

/** The picture story each game shows until the AI has something real to think about. Its numbers come from the actual models. */
export const Demo = ({ children }: { children: ReactNode }) => (
  <div className="demo"><p className="demo-tag">For example</p><ol>{children}</ol></div>
)
/** One picture with a few words under it. `n` sets when it appears. */
export const Scene = ({ n, caption, children }: { n: number; caption: string; children: ReactNode }) => (
  <li style={{ '--n': n } as CSSProperties}><div className="art">{children}</div><p>{caption}</p></li>
)
export const Meter = ({ value }: { value: number }) => <div className="bar"><b style={{ width: `${value * 100}%` }} /></div>

/** A meaning saved as text, one letter per number: M is zero, A is very negative and Y very positive. */
export const fromLetters = (letters: string) => [...letters].map((c) => (c.charCodeAt(0) - 77) / 108)
