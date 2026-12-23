import type { Sight } from '../../llm/doodler.ts'
import type { Point, Stroke } from '../../llm/pixels.ts'
import { ITEMS, type Item } from './items.ts'

export const ITEMS_PER_TRIP = 5
export const WIDTH = 400, HEIGHT = 300
/** What an item earns when the first, second or third line does the trick. */
export const PAY = [300, 200, 100]
export const LINES = PAY.length
/** With a hint, an item earns this at most. */
export const HINT_PAY = 100
/** How far one line can go, in screen units. */
export const INK = 450
/** Shorter than this is a slip of the finger, not a line. */
export const SLIP = 12
/** The guard must be this sure it's something harmless. */
export const SURE = 0.4

/** Nothing on this list gets through, even if it's a different thing from the one you're carrying. */
export const BANNED = new Set([...ITEMS.map((i) => i.name), 'axe', 'bear', 'knife', 'rifle', 'saw', 'tiger'])

export type Ruling = 'cleared' | 'spotted' | 'worse' | 'puzzled'
export interface Check { name: string; chance: number; ruling: Ruling }
export interface Look extends Sight { pixels: Float32Array }
export interface Result { item: Item; lines: Stroke[]; checks: Check[]; pay: number; look: Look }

export function check({ top: [{ name, chance }] }: Sight, item: Item): Check {
  const ruling = name === item.name ? 'spotted' : BANNED.has(name) ? 'worse' : chance >= SURE ? 'cleared' : 'puzzled'
  return { name, chance, ruling }
}
export const payFor = (lines: number, hinted: boolean) => hinted ? Math.min(HINT_PAY, PAY[lines - 1]) : PAY[lines - 1]

export function pack(last: Item[] = []) {
  const left = ITEMS.filter((i) => !last.includes(i))
  return Array.from({ length: ITEMS_PER_TRIP }, () => left.splice(Math.floor(Math.random() * left.length), 1)[0])
}

const gap = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1])
export const lengthOf = (line: Stroke) => line.slice(1).reduce((sum, p, i) => sum + gap(line[i], p), 0)
/** Adds a point to a line, stopping where the ink runs out. */
export function extend(line: Stroke, to: Point): Stroke {
  const from = line.at(-1)!, step = gap(from, to), left = INK - lengthOf(line)
  if (step < 2 || left <= 0) return line
  const part = Math.min(1, left / step)
  return [...line, [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part]]
}
