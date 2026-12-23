export type Mood = 'calm' | 'reading' | 'shocked' | 'bored' | 'angry' | 'smug' | 'won'

const BROWS: Partial<Record<Mood, string>> = { angry: 'M68 62L92 72M132 62L108 72', shocked: 'M70 58Q80 50 90 58M110 58Q120 50 130 58', bored: 'M70 68H92M108 68H130', smug: 'M70 68H92M108 62Q120 54 131 62' }
const MOUTHS: Record<Mood, string> = {
  calm: 'M88 106H112', reading: 'M92 106H108', bored: 'M86 108L94 104L102 108L110 104L116 107', smug: 'M86 104Q104 116 116 100',
  angry: 'M84 112V102H116V112ZM92 102V112M100 102V112M108 102V112', shocked: 'M100 100A8 9 0 1 0 100.1 100Z', won: 'M82 100H118Q116 118 100 118T82 100Z',
}

/** The AI judge: a robot in a powdered wig whose face follows the case. */
export function Judge({ mood }: { mood: Mood }) {
  return (
    <svg className={`judge ${mood}`} viewBox="0 0 200 180" aria-hidden="true">
      <path className="antenna" d="M100 26V10" /><circle className="bulb" cx="100" cy="8" r="6" />
      <path className="robe" d="M46 160Q48 126 80 124H120Q152 126 154 160Z" /><path className="collar" d="M88 124H112L106 146H94Z" />
      <g className="head">
        <rect className="metal" x="58" y="36" width="84" height="88" rx="18" />
        <rect className="screen" x="65" y="50" width="70" height="66" rx="12" />
        <g className="wig">{[[58, 44], [76, 30], [100, 25], [124, 30], [142, 44], [50, 66], [150, 66], [48, 88], [152, 88], [52, 110], [148, 110]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="14" /><path d={`M${x - 5} ${y}a5 5 0 1 1 5 5`} /></g>)}</g>
        <g className="eyes">
          {mood === 'won' ? <path className="stars" d="M81 72l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1zM119 72l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" />
            : [81, 119].map((x) => <circle key={x} cx={x} cy="83" r={mood === 'shocked' ? 9 : mood === 'bored' ? 4.5 : 6.5} />)}
        </g>
        {BROWS[mood] && <path className="line" d={BROWS[mood]} />}
        <path className={mood === 'won' || mood === 'shocked' ? 'line full' : 'line'} d={MOUTHS[mood]} />
      </g>
      <path className="desk" d="M8 152H192V180H8Z" /><path className="desk-top" d="M2 146H198V158H2Z" />
      <g className="gavel"><path className="handle" d="M160 134L188 122" /><rect x="146" y="124" width="17" height="24" rx="4" transform="rotate(-22 154 136)" /></g>
    </svg>
  )
}
