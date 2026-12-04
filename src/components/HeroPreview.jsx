import { useEffect, useRef, useState } from 'react'
import { Badge, Icon, Stars } from './ui.jsx'
import { cx } from '../lib/utils.js'

// זרם ביקורות לדוגמה — מסומן בבירור כהמחשה מתחת למסגרת
const STREAM = [
  { name: 'מיכל ש.', rating: 5, text: 'הגעתי בלי תור והתקבלתי תוך עשר דקות. תספורת מדויקת ומחיר הוגן.' },
  { name: 'אבי כהן', rating: 2, text: 'חיכיתי כמעט 40 דקות אחרי השעה שנקבעה, ואף אחד לא עדכן.' },
  { name: 'נועה ל.', rating: 5, text: 'הכי מקצועיים באזור. הקשיבו בדיוק למה שביקשתי.' },
  { name: 'דניאל מ.', rating: 4, text: 'שירות טוב ואווירה נעימה, רק החניה באזור קשה.' },
  { name: 'שירה ג.', rating: 3, text: 'התספורת יצאה טוב, אבל המחיר עלה בלי הודעה מראש.' },
]
const SPARK = [4.3, 4.35, 4.32, 4.4, 4.46, 4.5, 4.55, 4.6, 4.62, 4.7]

function Sparkline() {
  const w = 120, h = 36
  const min = Math.min(...SPARK), max = Math.max(...SPARK)
  const pts = SPARK.map((v, i) => `${(i / (SPARK.length - 1)) * w},${h - 3 - ((v - min) / (max - min)) * (h - 6)}`).join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} dir="ltr" aria-hidden>
      <polyline points={pts} fill="none" stroke="#10B981" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={w} cy={3} r="2.5" fill="#10B981" />
    </svg>
  )
}

export default function HeroPreview() {
  const [rows, setRows] = useState(() => [
    { ...STREAM[2], id: 2, state: 'done' },
    { ...STREAM[3], id: 3, state: 'done' },
  ])
  const [score, setScore] = useState(82)
  const next = useRef(0)

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    let draftTimer
    const tick = () => {
      const i = next.current % STREAM.length
      const id = Date.now()
      next.current += 1
      setRows((r) => [{ ...STREAM[i], id, state: 'drafting' }, ...r].slice(0, 3))
      draftTimer = setTimeout(() => {
        setRows((r) => r.map((x) => (x.id === id ? { ...x, state: 'done' } : x)))
        setScore((s) => (s >= 88 ? 82 : s + 1))
      }, 1400)
    }
    const first = setTimeout(tick, 900)
    const int = setInterval(tick, 3600)
    return () => { clearTimeout(first); clearInterval(int); clearTimeout(draftTimer) }
  }, [])

  return (
    <div className="mx-auto mt-14 max-w-4xl text-start">
      <div className="surface overflow-hidden rounded-[20px]">
        <div className="flex items-center justify-between gap-3 px-4 py-3 hairline-b sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src="/logo-mark.png" alt="" className="h-4 w-auto" />
            <span className="truncate text-[13px] text-muted">לוח בקרה <span className="text-faint">/</span> <span className="text-text">מספרת גל, חולון</span></span>
          </div>
          <Badge tone="mint"><span className="size-1.5 rounded-full bg-mint animate-pulse-dot" />חי</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[230px_minmax(0,1fr)]">
          <aside className="grid grid-cols-3 gap-px bg-white/[0.06] md:grid-cols-1 md:border-e md:border-white/[0.06] md:bg-transparent">
            <div className="bg-card p-4 md:p-5 md:hairline-b">
              <div className="t-label text-[12px]">Repli Score</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="num text-[28px] font-semibold leading-none tracking-[-0.02em] text-white md:text-[34px]">{score}</span>
                <span className="num hidden text-[12px] text-mint-2 sm:inline" dir="ltr">+{score - 76}</span>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-mint transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ width: `${score}%` }} />
              </div>
            </div>
            <div className="bg-card p-4 md:p-5 md:hairline-b">
              <div className="t-label text-[12px]">דירוג בגוגל</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="num text-[28px] font-semibold leading-none tracking-[-0.02em] text-white md:text-[34px]">4.7</span>
                <span className="text-[13px] text-[#FBBF24]">★</span>
              </div>
              <div className="mt-2 hidden md:block"><Sparkline /></div>
            </div>
            <div className="bg-card p-4 md:p-5">
              <div className="t-label text-[12px]">נענו החודש</div>
              <div className="num mt-1 text-[28px] font-semibold leading-none tracking-[-0.02em] text-white md:text-[34px]">100%</div>
              <div className="mt-2 hidden text-[12px] text-faint md:block">12 מתוך 12 ביקורות</div>
            </div>
          </aside>

          <div className="min-w-0 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-[14px] font-medium text-white">ביקורות אחרונות</div>
              <div className="flex items-center gap-1.5 text-[12px] text-faint"><Icon.bell size={14} /> התראה על כל ביקורת</div>
            </div>
            <ul className="space-y-2">
              {rows.map((r) => (
                <li key={r.id} className="inset flex items-start gap-3 rounded-xl p-3 animate-row-in">
                  <div className={cx('grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-semibold', r.rating <= 3 ? 'bg-bad/12 text-bad-soft' : 'bg-white/[0.06] text-text')}>{r.name.charAt(0)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[13.5px] font-medium text-white">{r.name}</span>
                      <Stars value={r.rating} size={11} />
                    </div>
                    <p className="mt-0.5 truncate text-[13px] text-muted">{r.text}</p>
                  </div>
                  <div className="hidden shrink-0 sm:block">
                    {r.state === 'drafting' ? (
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-brand-soft"><Icon.spark size={14} className="animate-pulse-dot" /> מנסח תגובה</span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-mint-2"><Icon.check size={14} /> תגובה מוכנה</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-[12px] text-faint">דוגמה להמחשה: ככה נראה לוח הבקרה של עסק מחובר.</p>
    </div>
  )
}
