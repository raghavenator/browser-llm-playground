const JURORS = [
  { color: '#ffb34d', extra: 'M10 16Q24 -4 38 16Z' }, // cap
  { color: '#7ed0ff', extra: 'M13 22H22V29H13ZM26 22H35V29H26ZM22 25H26', line: true }, // glasses
  { color: '#ff93b8', extra: 'M24 9L14 3V15ZM24 9L34 3V15Z' }, // bow
  { color: '#9be27a', extra: 'M15 11V-3H33V11H38V14H10V11Z' }, // top hat
  { color: '#c9a2ff', extra: 'M17 9L14 -2L22 6L24 -4L26 6L34 -2L31 9Z' }, // spiky hair
  { color: '#ffe066', extra: 'M24 33Q18 28 13 34Q19 38 24 34Q29 38 35 34Q30 28 24 33Z' }, // mustache
  { color: '#6fe0cb', extra: 'M12 14L10 0L20 8L24 -3L28 8L38 0L36 14Z' }, // crown
  { color: '#ff9d7a', extra: 'M24 11A8 8 0 1 1 24.1 11Z' }, // bun
  { color: '#a9b8ff', extra: 'M8 9L10 -3L20 8ZM40 9L38 -3L28 8Z' }, // cat ears
  { color: '#f2a7ee', extra: 'M24 -9L14 12H34Z' }, // party hat
]

/** Ten jurors. Each 10% of doubt wins one of them over. */
export function Jury({ doubt }: { doubt: number }) {
  const sure = Math.floor(doubt / 10)
  return (
    <div className="jury" role="img" aria-label={`${sure} of ${JURORS.length} jurors are on your side.`}>
      {JURORS.map(({ color, extra, line }, i) => {
        const yours = i < sure
        return (
          <svg key={i} className={yours ? 'yours' : ''} viewBox="0 -10 48 58" style={{ animationDelay: `${(i % 5) * 0.08}s` }}>
            <circle cx="24" cy="27" r="18" fill={color} />
            {yours ? <path className="line" d="M14 26Q17 20 20 26M28 26Q31 20 34 26" /> : <><circle className="dot" cx="17.5" cy="26" r="2.4" /><circle className="dot" cx="30.5" cy="26" r="2.4" /><path className="line" d="M13 20L21 22M35 20L27 22" /></>}
            <path className={yours ? 'grin' : 'line'} d={yours ? 'M16 33H32Q30 42 24 42T16 33Z' : 'M18 39Q24 34 30 39'} />
            <path className={line ? 'line' : 'extra'} d={extra} />
          </svg>
        )
      })}
    </div>
  )
}
