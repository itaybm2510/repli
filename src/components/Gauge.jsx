import { useEffect, useState } from 'react'
import { scoreLabel } from '../lib/score.js'

function useCountUp(target, ms = 1100) {
  const [v, setV] = useState(0)
  useEffect(() => {
    let raf
    const start = performance.now()
    const tick = (now) => {
      const p = Math.min(1, (now - start) / ms)
      const e = 1 - Math.pow(1 - p, 4)
      setV(Math.round(target * e))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return v
}

export default function Gauge({ score = 0, size = 220 }) {
  const shown = useCountUp(score)
  const [drawn, setDrawn] = useState(0)
  useEffect(() => { const t = setTimeout(() => setDrawn(score), 40); return () => clearTimeout(t) }, [score])

  const r = 84
  const C = 2 * Math.PI * r
  const arc = 0.75 // 270°
  const len = C * arc
  const off = len * (1 - drawn / 100)
  const label = scoreLabel(score)
  const color = label.tone === 'bad' ? '#F43F5E' : label.tone === 'warn' ? '#F59E0B' : '#10B981'

  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200" width={size} height={size} className="-rotate-[225deg]" aria-hidden>
        <circle cx="100" cy="100" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${len} ${C}`} />
        <circle cx="100" cy="100" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={`${len} ${C}`} strokeDashoffset={off}
          style={{ transition: 'stroke-dashoffset 1200ms cubic-bezier(0.16, 1, 0.3, 1), stroke 300ms' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
        <div className="text-[12px] font-medium text-muted">Repli Score</div>
        <div className="num mt-0.5 text-[60px] font-semibold leading-none tracking-[-0.03em] text-white">{shown}</div>
        <div className="mt-2 text-[13px] font-medium" style={{ color }}>{label.text}</div>
      </div>
    </div>
  )
}
