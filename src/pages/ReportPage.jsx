import { useEffect, useState } from 'react'
import Gauge from '../components/Gauge.jsx'
import ReviewReply from '../components/ReviewReply.jsx'
import Footer from '../components/Footer.jsx'
import { SignupModal } from '../components/Modals.jsx'
import { Badge, Button, Card, Eyebrow, Logo, Spinner, Stars } from '../components/ui.jsx'
import { store } from '../lib/store.js'
import { notify, refreshPlace } from '../lib/api.js'
import { cx, dateStr, fmt, sessionOnce } from '../lib/utils.js'

export function TrendChart({ points }) {
  const W = 640, H = 200, P = 28, L = 40
  if (!points?.length) return null
  const ys = points.map((p) => p.rating)
  const min = Math.max(1, Math.floor((Math.min(...ys) - 0.2) * 10) / 10)
  const max = Math.min(5, Math.ceil((Math.max(...ys) + 0.2) * 10) / 10)
  const x = (i) => (points.length === 1 ? W / 2 : L + (i * (W - P - L)) / (points.length - 1))
  const y = (v) => H - P - ((v - min) / Math.max(0.1, max - min)) * (H - P * 2)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.rating).toFixed(1)}`).join(' ')
  const area = `${d} L${x(points.length - 1)},${H - P} L${x(0)},${H - P} Z`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" dir="ltr" role="img" aria-label="מגמת דירוג לאורך זמן">
      <defs>
        <linearGradient id="tr-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4F46E5" stopOpacity="0.18" /><stop offset="100%" stopColor="#4F46E5" stopOpacity="0" /></linearGradient>
      </defs>
      {[0, 0.5, 1].map((t) => {
        const v = min + (max - min) * t
        return (
          <g key={t}>
            <line x1={L} x2={W - P} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.06)" />
            <text x={L - 8} y={y(v) + 4} fontSize="11" fill="#64748B" textAnchor="end" style={{ fontVariantNumeric: 'tabular-nums' }}>{v.toFixed(1)}</text>
          </g>
        )
      })}
      {points.length > 1 && <path d={area} fill="url(#tr-a)" />}
      {points.length > 1 && <path d={d} fill="none" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.rating)} r="4" fill="#0B1020" stroke={i === points.length - 1 ? '#10B981' : '#6366F1'} strokeWidth="2" />
          <text x={x(i)} y={H - 6} fontSize="11" fill="#64748B" textAnchor="middle">{new Date(p.ts).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })}</text>
        </g>
      ))}
    </svg>
  )
}

export default function ReportPage({ id }) {
  const [r, setR] = useState(undefined)
  const [plan, setPlan] = useState(null)
  const [live, setLive] = useState(null)

  useEffect(() => {
    store.getReport(id).then((data) => {
      setR(data)
      // נתוני Google מוצגים טריים בכל פתיחה (לא נשמרים) — בהתאם לתנאי Google Maps Platform
      if (data?.business?.placeId) refreshPlace(data.business.placeId).then(setLive).catch(() => {})
      if (data && sessionOnce(`repli:rv:${id}`)) {
        store.trackEvent('report_view', { reportId: id })
        notify(`👀 דוח נצפה: ${data.business?.name}`, `קישור ${id}`, 'eyes')
      }
    }).catch(() => setR(null))
  }, [id])

  if (r === undefined) return <div className="grid min-h-dvh place-items-center"><Spinner className="size-6 text-brand" /></div>
  if (!r) {
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-center">
        <div><Logo className="justify-center" /><p className="mt-6 text-muted">הדוח לא נמצא או שהקישור פג תוקף.</p><Button className="mt-5" href="/">לסורק החינמי</Button></div>
      </div>
    )
  }

  const b = live ? { ...r.business, ...live.business } : r.business
  const history = [...(r.history || []), ...(live ? [{ ts: Date.now(), rating: live.business.rating, reviewCount: live.business.reviewCount, score: live.score }] : [])]
  const last = history[history.length - 1] || { rating: b.rating, reviewCount: b.reviewCount, score: r.score }
  const first = history[0] || last
  const delta = Math.round((last.rating - first.rating) * 10) / 10
  const rows = [{ ...b, rating: last.rating, reviewCount: last.reviewCount, me: true }, ...((live?.competitors) || r.competitors || [])].sort((x, y) => y.rating - x.rating)
  const openUrl = b.reviewUrl || b.mapsUrl

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[380px] w-[800px] -translate-x-1/2 rounded-full bg-brand/10 blur-[120px]" aria-hidden />
      <header className="relative mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <Logo size={24} />
        <Badge tone="muted">דוח פרטי · עודכן {dateStr(r.updatedAt || r.createdAt)}</Badge>
      </header>

      <main className="relative mx-auto max-w-5xl space-y-4 px-5 pb-16 pt-6">
        <div className="animate-fade-up">
          <Eyebrow>דוח מוניטין פרטי</Eyebrow>
          <h1 className="t-h2 mt-5">{b.name}</h1>
          <div className="mt-2 text-[14px] text-muted">{[b.category, b.city].filter(Boolean).join(' · ')}</div>
          {r.mode === 'demo' && <div className="mt-3"><Badge tone="warn">דוח הדגמה: נתונים מדומים</Badge></div>}
          {live && <div className="mt-3"><Badge tone="mint">נתונים חיים מ-Google</Badge></div>}
          {r.note && <p className="mt-4 max-w-2xl rounded-xl hairline bg-white/[0.03] p-4 text-[14.5px] leading-relaxed text-white/85">{r.note}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-[300px_minmax(0,1fr)]">
          <Card className="p-5"><Gauge score={last.score ?? r.score} size={200} /></Card>
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="t-h3">מגמת דירוג בגוגל</div>
              {history.length > 1 && <Badge tone={delta >= 0 ? 'mint' : 'bad'}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}★ מאז {dateStr(first.ts)}</Badge>}
            </div>
            <div className="mt-3"><TrendChart points={history.length ? history : [{ ts: r.createdAt, rating: b.rating }]} /></div>
            {history.length <= 1 && <p className="mt-2 text-[12.5px] text-faint">הגרף מתמלא עם כל עדכון של הנתונים.</p>}
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-white/[0.03] p-3"><div className="num text-[22px] font-semibold text-white">{fmt(last.rating, 1)}★</div><div className="text-[12px] text-muted">דירוג</div></div>
              <div className="rounded-lg bg-white/[0.03] p-3"><div className="num text-[22px] font-semibold text-white">{fmt(last.reviewCount)}</div><div className="text-[12px] text-muted">ביקורות</div></div>
              <div className="rounded-lg bg-white/[0.03] p-3"><div className="num text-[22px] font-semibold text-white">#{rows.findIndex((x) => x.me) + 1}</div><div className="text-[12px] text-muted">באזור</div></div>
            </div>
          </Card>
        </div>

        {r.competitors?.length > 0 && (
          <Card className="p-5">
            <div className="t-h3 mb-4">מול המתחרים</div>
            <div className="space-y-2">
              {rows.map((x, i) => (
                <div key={i} className={cx('flex items-center justify-between gap-3 rounded-xl px-4 py-3', x.me ? 'border border-brand/30 bg-brand/[0.07]' : 'inset')}>
                  <div className="flex min-w-0 items-center gap-2"><span className="num w-4 text-faint">{i + 1}</span><span className="truncate font-medium">{x.name}</span>{x.me && <Badge tone="brand">אתה</Badge>}</div>
                  <div className="flex shrink-0 items-center gap-3 text-[14px]"><Stars value={x.rating} size={11} /><span className="num font-semibold">{fmt(x.rating, 1)}</span><span className="num w-14 text-start text-muted">{fmt(x.reviewCount)}</span></div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {r.reviews?.length > 0 && (
          <Card className="p-5">
            <div className="t-h3 mb-1">ביקורות ותגובות מוכנות</div>
            <div className="mb-4 text-[13px] text-muted">העתיקו את התגובה, לחצו "פתח בגוגל" והדביקו. זה לוקח 10 שניות.</div>
            <div className="grid gap-4 md:grid-cols-2">
              {r.reviews.map((rv, i) => (
                <ReviewReply key={i} review={rv} businessName={b.name} category={b.category} openUrl={openUrl} presetReply={rv.reply} delay={i * 700} compact />
              ))}
            </div>
          </Card>
        )}

        {!r.isClient && (
          <Card className="flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-7">
            <div>
              <div className="text-[20px] font-semibold tracking-[-0.01em] text-white">רוצה שזה יקרה אוטומטית כל יום?</div>
              <p className="mt-1 max-w-lg text-[14.5px] text-muted">התראה על כל ביקורת, תגובה מוכנה, QR לאיסוף ביקורות ומעקב מתחרים. 14 יום ב-49 ₪, ביטול בקליק.</p>
            </div>
            <Button variant="primary" size="lg" className="w-full shrink-0 sm:w-auto" onClick={() => { store.trackEvent('pricing_click', { plan: 'trial', from: 'report' }); setPlan('trial') }}>מתחילים עכשיו</Button>
          </Card>
        )}
      </main>
      <Footer />
      <SignupModal plan={plan} onClose={() => setPlan(null)} />
    </div>
  )
}
