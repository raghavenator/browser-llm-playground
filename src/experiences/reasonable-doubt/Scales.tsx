/** Scales of justice that tip from the charge toward doubt as the jury moves. */
export function Scales({ doubt }: { doubt: number }) {
  const tilt = (doubt - 50) / 50 * 13
  const drop = Math.sin(tilt * Math.PI / 180) * 105
  const pan = (x: number, y: number, label: string) => (
    <g className="pan" style={{ transform: `translate(${x}px, ${y}px)` }}>
      <path d="M0 0L-32 58M0 0L32 58" className="chain" />
      <path d="M-40 58H40C36 78 18 84 0 84S-36 78 -40 58Z" className="bowl" />
      <text y="106" textAnchor="middle">{label}</text>
    </g>
  )
  return (
    <svg className="scales" viewBox="0 0 320 178" role="img" aria-label={`The jury has ${doubt}% doubt. You need 100%.`}>
      <path d="M160 30V160M118 166H202M138 158H182" className="post" />
      <g className="beam" style={{ transform: `rotate(${tilt}deg)` }}><path d="M55 34H265" /></g>
      <circle cx="160" cy="34" r="9" className="hub" />
      {pan(55, 34 - drop, 'Charge')}
      {pan(265, 34 + drop, 'Doubt')}
    </svg>
  )
}
