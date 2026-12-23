export type Point = [x: number, y: number]
export type Stroke = Point[]
/** The model sees every doodle as a 28 by 28 grid. */
export const GRID = 28

/** Centers and scales a doodle to fill the grid, as in the model's training pictures. 0 is empty, 1 is ink. */
export function toPixels(strokes: Stroke[]): Float32Array {
  const pixels = new Float32Array(GRID * GRID), points = strokes.flat()
  if (!points.length) return pixels
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1])
  const left = Math.min(...xs), top = Math.min(...ys), width = Math.max(...xs) - left, height = Math.max(...ys) - top
  // Training pictures: the longest side is 256 units, lines are 16 wide, with a margin of 24 all round.
  const scale = 256 / Math.max(width, height, 1), unit = GRID / 304, radius = 8 * unit
  const place = ([x, y]: Point): Point => [
    ((x - left - width / 2) * scale + 152) * unit, ((y - top - height / 2) * scale + 152) * unit,
  ]
  const FINE = 4, size = GRID * FINE, ink = new Uint8Array(size * size)
  for (const stroke of strokes) {
    const path = stroke.map(place)
    for (let i = 0; i < path.length; i++) {
      const [ax, ay] = path[Math.max(0, i - 1)], [bx, by] = path[i]
      const dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy
      const from = (a: number, b: number) => Math.max(0, Math.floor((Math.min(a, b) - radius) * FINE))
      const to = (a: number, b: number) => Math.min(size - 1, Math.ceil((Math.max(a, b) + radius) * FINE))
      for (let y = from(ay, by); y <= to(ay, by); y++) for (let x = from(ax, bx); x <= to(ax, bx); x++) {
        const px = (x + 0.5) / FINE, py = (y + 0.5) / FINE
        const t = long ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / long)) : 0
        if ((px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2 <= radius * radius) ink[y * size + x] = 1
      }
    }
  }
  ink.forEach((v, i) => { if (v) pixels[Math.floor(Math.floor(i / size) / FINE) * GRID + Math.floor((i % size) / FINE)] += 1 / (FINE * FINE) })
  return pixels
}
