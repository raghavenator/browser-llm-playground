export type Mood = 'asleep' | 'waiting' | 'scanning' | 'suspicious' | 'puzzled' | 'fooled' | 'alarmed'

const MOUTHS: Record<Mood, string> = {
  asleep: 'M84 111h14', waiting: 'M80 111h22', scanning: 'M84 111h14', suspicious: 'M80 114q11-8 22 0', puzzled: 'M80 112q5-6 11 0t11 0', fooled: 'M78 108q13 14 26 0', alarmed: 'M82 107h18v10h-18z',
}

/** Officer Bolt, the customs robot: a peaked cap, one big eye and a proud mustache. */
export function Guard({ mood }: { mood: Mood }) {
  return (
    <svg className={`guard ${mood}`} viewBox="0 0 182 170" role="img" aria-label={`Officer Bolt, a robot guard, looks ${mood}`}>
      <path className="coat" d="M26 170c0-30 24-40 65-40s65 10 65 40z" />
      <path className="tie" d="M83 131h16l-4 10 6 29H81l6-29z" />
      <path className="metal" d="M34 78H24v24h10M148 78h10v24h-10" />
      <rect className="metal" x="34" y="48" width="114" height="80" rx="18" />
      <g className="eye"><circle className="glass" cx="91" cy="74" r="20" /><circle className="pupil" cx="91" cy="74" r="9" /><path className="lid" d="M69 72a22 22 0 0 1 44 0z" /></g>
      <path className="mustache" d="M91 97c-6-7-22-7-27 2-3 5-9 5-13 2 4 12 28 13 40 3 12 10 36 9 40-3-4 3-10 3-13-2-5-9-21-9-27-2z" />
      <path className="mouth" d={MOUTHS[mood]} />
      <g className="cap"><path d="M32 48C26 20 48 8 91 8s65 12 59 40z" /><path className="brim" d="M26 50c20-12 110-12 130 0-14 8-116 8-130 0z" /><path className="badge" d="m91 14 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" /></g>
      <circle className="lamp" cx="91" cy="5" r="5" />
    </svg>
  )
}
