import { FLAGS, type Color, type Flag, type FlagSpec, type Part } from './flags.ts'

export interface Guess { flag: Flag; score: number; confidence: number }

const NEAR: Record<string, number> = { 'maroon red': 0.6, 'blue lightblue': 0.6, 'orange yellow': 0.4, 'orange red': 0.3 }
function colorMatch(a?: Color, b?: Color) {
  if (!a || !b || a === 'unknown' || b === 'unknown') return 0.4
  return a === b ? 1 : NEAR[[a, b].sort().join(' ')] ?? 0
}

function fieldMatch(a: Color[], b: Color[]) {
  const len = Math.max(a.length, b.length)
  let ordered = 0
  for (let i = 0; i < Math.min(a.length, b.length); i++) ordered += colorMatch(a[i], b[i])
  const covered = b.reduce((s, c) => s + Math.max(...a.map((x) => colorMatch(x, c))), 0) / b.length
  return 0.7 * (ordered / len) + 0.3 * covered
}

const CROSSES = ['nordic', 'plus', 'saltire']
function partMatch(a: Part, b: Part) {
  const kind = a.kind === b.kind ? 1 : CROSSES.includes(a.kind) && CROSSES.includes(b.kind) ? 0.6 : 0
  if (!kind) return 0
  const outline = a.outline || b.outline ? (a.outline && b.outline ? colorMatch(a.outline, b.outline) : 0) : 1
  const count = (a.count ?? 1) === (b.count ?? 1) ? 1 : (a.count ?? 1) > 1 && (b.count ?? 1) > 1 ? 0.7 : 0
  return kind * (0.5 + 0.3 * colorMatch(a.color, b.color) + 0.1 * outline + 0.1 * count)
}

function score(seen: FlagSpec, flag: Flag) {
  const layout = seen.layout === flag.layout ? 1 : 0
  const most = Math.max(seen.parts.length, flag.parts.length)
  const parts = most ? flag.parts.reduce((s, p) => s + Math.max(0, ...seen.parts.map((q) => partMatch(q, p))), 0) / most : 1
  return 0.2 * layout + 0.45 * fieldMatch(seen.colors, flag.colors) + 0.35 * parts
}

/** Compares the drawing with every known flag. It is never told which one the player has. */
export function guessFlags(seen: FlagSpec): Guess[] {
  if (seen.colors.every((c) => c === 'unknown') && !seen.parts.length) return []
  const scored = FLAGS.map((flag) => ({ flag, score: score(seen, flag) }))
  const total = scored.reduce((s, g) => s + Math.exp(g.score * 18), 0)
  return scored.map((g) => ({ ...g, confidence: Math.exp(g.score * 18) / total })).sort((a, b) => b.score - a.score)
}

/** Sure enough to commit: clearly ahead of the runner-up. */
export const isSure = (g: Guess[]) => g.length > 1 && g[0].confidence - g[1].confidence >= 0.05
