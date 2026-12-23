import { HEX, type Color, type FlagSpec, type Part } from './flags.ts'

const W = 300, H = 200
const star = (cx: number, cy: number, r: number) => Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.39 : r
  return `${cx + q * Math.cos(a)},${cy + q * Math.sin(a)}`
}).join(' ')

function Shape({ part, spec, solo }: { part: Part; spec: FlagSpec; solo: boolean }) {
  const fallback: Color = spec.colors.includes('white') ? 'grey' : 'white'
  const fill = HEX[part.color ?? fallback], edge = part.outline && HEX[part.outline]
  const [cx, cy] = part.pos === 'canton' ? [50, 50] : part.pos === 'hoist' ? [48, 100] : [150, 100]
  const small = part.pos === 'canton' || part.pos === 'hoist'
  const cross = (x: number, a: number, b: number, w: number, color: string) =>
    <path d={`M${x} ${a}V${H - a}M${b} 100H${b ? x * 2 - b : W}`} stroke={color} strokeWidth={w} />
  switch (part.kind) {
    case 'nordic': return <>{edge && cross(110, 0, 0, 50, edge)}{cross(110, 0, 0, edge ? 24 : 38, fill)}</>
    case 'plus': return <>{edge && cross(150, 32, 82, 52, edge)}{cross(150, 40, 90, 38, fill)}</>
    case 'saltire': return <>{edge && <path d="M0 0 300 200M300 0 0 200" stroke={edge} strokeWidth="50" />}<path d="M0 0 300 200M300 0 0 200" stroke={fill} strokeWidth="30" /></>
    case 'triangle': return <path d="M0 0 130 100 0 200Z" fill={fill} />
    case 'canton': return <rect width="100" height="100" fill={fill} />
    case 'circle': return <circle cx={cx} cy={cy} r={small ? 24 : 50} fill={fill} />
    case 'crescent': return <path transform={`translate(${small ? cx : solo ? 150 : 112} ${cy}) scale(${small ? 0.5 : 1})`} d="M22-38A46 46 0 1 0 22 38 37 37 0 1 1 22-38Z" fill={fill} />
    case 'star': {
      const n = part.count ?? 1
      if (n === 5 && part.pos === 'canton') return <g fill={fill}><polygon points={star(50, 50, 30)} />{[[100, 20], [120, 40], [120, 70], [100, 90]].map(([x, y]) => <polygon key={y} points={star(x, y, 10)} />)}</g>
      if (n > 1) return <g fill={fill}>{Array.from({ length: Math.min(n, 9) }, (_, i) => <polygon key={i} points={star(cx + (i - (n - 1) / 2) * (small ? 20 : 44), cy, small ? 10 : 20)} />)}</g>
      return <polygon points={star(solo || small ? cx : 178, cy, small ? 26 : solo ? 40 : 24)} fill={fill} />
    }
  }
}

export function FlagSvg({ spec, label }: { spec: FlagSpec; label: string }) {
  const weights = spec.colors.map((_, i) => spec.weights?.[i] ?? 1)
  const total = weights.reduce((a, b) => a + b, 0)
  const upright = spec.layout === 'vertical', size = upright ? W : H
  const crescent = spec.parts.some((p) => p.kind === 'crescent')
  let at = 0
  return (
    <svg className="flag" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {spec.colors.map((c, i) => {
        const from = at, len = (weights[i] / total) * size
        at += len
        // Overlap by half a unit so no gap shows between stripes.
        return <rect key={i} x={upright ? from : 0} y={upright ? 0 : from} width={upright ? len + 0.5 : W} height={upright ? H : len + 0.5} fill={HEX[c]} />
      })}
      {spec.parts.map((p) => <Shape key={p.kind} part={p} spec={spec} solo={p.kind === 'crescent' ? !spec.parts.some((q) => q.kind === 'star') : !crescent} />)}
    </svg>
  )
}
