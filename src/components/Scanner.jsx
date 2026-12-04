import { useEffect, useRef, useState } from 'react'
import Gauge from './Gauge.jsx'
import ReviewReply from './ReviewReply.jsx'
import { Badge, Button, Card, Icon, Stars } from './ui.jsx'
import { runScan, notify } from '../lib/api.js'
import { store } from '../lib/store.js'
import { cx, fmt } from '../lib/utils.js'

const STEPS = ['מאתר את העסק בגוגל מפות', 'קורא את הביקורות האחרונות', 'משווה ל-3 מתחרים באזור', 'מחשב Repli Score']
const EXAMPLES = ['מספרת גל בחולון', 'פיצה רומא רמת גן', 'מוסך האחים כהן חיפה']

export default function Scanner({ onPricing, idle = null }) {
  const [q, setQ] = useState('')
  const [phase, setPhase] = useState('idle') // idle | scanning | done | not_found
  const [step, setStep] = useState(0)
  const [result, setResult] = useState(null)
  const resultsRef = useRef(null)

  const scan = async (e, override) => {
    e?.preventDefault()
    const query = (override ?? q).trim()
    if (query.length < 2 || phase === 'scanning') return
    if (override) setQ(override)
    setPhase('scanning')
    setStep(0)
    setResult(null)
    store.trackEvent('scan_start')

    const ticker = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 620)
    const [res] = await Promise.all([runScan(query), new Promise((r) => setTimeout(r, 2600))])
    clearInterval(ticker)

    if (res.mode === 'not_found') { setPhase('not_found'); return }
    setStep(STEPS.length)
    setResult(res)
    setPhase('done')

    store.saveScan(res).then((id) => store.trackEvent('scan', { scanId: id, mode: res.mode })).catch(() => {})
    notify(
      `🔎 סריקה חדשה: ${res.business.name}`,
      `ציון ${res.score} · ${res.business.rating}★ (${res.business.reviewCount} ביקורות) · ${res.business.city || ''} · ${res.mode === 'live' ? 'Google' : 'הדגמה'}`,
      'mag',
    )
  }

  useEffect(() => {
    if (phase === 'done') setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }, [phase])

  return (
    <div>
      <form onSubmit={scan} className="mx-auto max-w-2xl" role="search">
        <div className="surface flex flex-col gap-2 rounded-2xl p-2 transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-within:border-brand/50 focus-within:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05),0_0_0_4px_rgba(79,70,229,0.14)] sm:flex-row sm:items-center">
          <label htmlFor="biz" className="sr-only">שם העסק שלך בגוגל</label>
          <div className="flex flex-1 items-center gap-3 px-3">
            <Icon.search size={20} className="text-faint" />
            <input
              id="biz" value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="שם העסק ועיר, למשל: מספרת גל חולון"
              maxLength={100} autoComplete="off" enterKeyHint="search"
              className="h-12 w-full bg-transparent text-[16px] text-white placeholder:text-faint focus:outline-none sm:h-[52px] sm:text-[17px]"
            />
          </div>
          <Button type="submit" size="lg" loading={phase === 'scanning'} className="w-full sm:w-auto sm:px-7">
            סרוק את העסק שלי
          </Button>
        </div>
      </form>

      {phase === 'idle' && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[13px] text-faint">
          <span>לדוגמה:</span>
          {EXAMPLES.map((ex) => (
            <button key={ex} onClick={() => scan(null, ex)} className="press h-8 rounded-full border border-white/[0.08] px-3 text-muted hover:border-white/[0.14] hover:text-white">{ex}</button>
          ))}
        </div>
      )}

      <p className="mx-auto mt-4 max-w-xl text-center text-[12.5px] leading-relaxed text-faint">
        <Icon.lock size={13} className="me-1.5 inline-block -translate-y-px align-middle" />
        חינם ובלי הרשמה. שם העסק נשמר אצלנו לצורך האבחון. <a href="#privacy" className="underline decoration-white/20 underline-offset-2 hover:text-muted">פרטיות</a>
      </p>

      {phase === 'idle' && idle}

      {phase === 'scanning' && <ScanningState step={step} />}

      {phase === 'not_found' && (
        <Card className="mx-auto mt-10 max-w-md p-6 text-center animate-fade-up">
          <Icon.alert size={20} className="mx-auto text-warn" />
          <div className="mt-3 font-medium text-white">לא מצאנו את העסק בגוגל מפות</div>
          <p className="mt-1 text-[14px] text-muted">נסו להוסיף את העיר, או לכתוב את השם בדיוק כמו בפרופיל.</p>
        </Card>
      )}

      {phase === 'done' && result && (
        <div ref={resultsRef} className="scroll-mt-24">
          <Results r={result} onPricing={onPricing} />
        </div>
      )}
    </div>
  )
}

function ScanningState({ step }) {
  return (
    <div className="mx-auto mt-10 grid max-w-4xl gap-4 text-start md:grid-cols-[300px_minmax(0,1fr)]" aria-live="polite">
      <Card className="p-5 animate-fade-up">
        <ul className="space-y-3.5">
          {STEPS.map((s, i) => (
            <li key={s} className={cx('flex items-center gap-3 text-[14px] transition-colors duration-200', i > step ? 'text-faint' : 'text-text')}>
              <span className={cx('grid size-5 place-items-center rounded-full transition-colors duration-200', i < step ? 'bg-mint text-ink' : i === step ? 'border-[1.5px] border-brand' : 'border border-white/15')}>
                {i < step ? <Icon.check size={12} strokeWidth="2.25" /> : i === step ? <span className="size-1.5 rounded-full bg-brand animate-pulse-dot" /> : null}
              </span>
              {s}
            </li>
          ))}
        </ul>
      </Card>
      <Card className="hidden p-5 md:block" aria-hidden>
        <div className="skeleton h-4 w-40 rounded" />
        <div className="mt-5 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-4"><div className="skeleton h-3.5 flex-1 rounded" /><div className="skeleton h-3.5 w-16 rounded" /><div className="skeleton h-3.5 w-10 rounded" /></div>
          ))}
        </div>
      </Card>
    </div>
  )
}

function Stat({ label, value, sub, tone }) {
  return (
    <div className="inset rounded-xl p-4">
      <div className="text-[12.5px] text-muted">{label}</div>
      <div className={cx('num mt-1.5 text-[26px] font-semibold leading-none tracking-[-0.02em] text-white', tone === 'bad' && '!text-bad-soft', tone === 'warn' && '!text-warn')}>{value}</div>
      {sub && <div className="mt-2 text-[12px] leading-snug text-faint">{sub}</div>}
    </div>
  )
}

const TONE_ICON = { bad: [Icon.alert, 'text-bad-soft'], warn: [Icon.trend, 'text-warn'], good: [Icon.shield, 'text-mint'] }

function Results({ r, onPricing }) {
  const b = r.business
  const rows = [{ ...b, me: true }, ...r.competitors].sort((x, y) => y.rating - x.rating || y.reviewCount - x.reviewCount)
  const maxCount = Math.max(...rows.map((x) => x.reviewCount || 0), 1)
  const rank = rows.findIndex((x) => x.me) + 1
  const openUrl = b.reviewUrl || b.mapsUrl

  return (
    <div className="mx-auto mt-12 max-w-5xl space-y-4 text-start">
      {r.mode === 'demo' && (
        <div className="flex items-start gap-3 rounded-xl border border-warn/25 bg-warn/[0.06] px-4 py-3 text-[13.5px] leading-relaxed text-warn animate-fade-up">
          <Icon.alert size={18} className="mt-0.5" />
          <span><b className="font-semibold">מצב הדגמה.</b> הנתונים מדומים ומראים איך ייראה האבחון. הם לא נלקחו מגוגל. החיבור לנתונים אמיתיים מופעל אחרי שמגדירים מפתח Google Places.</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Card className="min-w-0 p-6 animate-fade-up">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-[18px] font-semibold tracking-[-0.01em] text-white">{b.name}</div>
              <div className="mt-0.5 flex items-center gap-1.5 truncate text-[13px] text-muted"><Icon.pin size={14} />{[b.category, b.city].filter(Boolean).join(' · ')}</div>
            </div>
            {r.mode === 'live' && <Badge tone="mint">Google</Badge>}
          </div>
          <Gauge score={r.score} />
          <div className="mt-3 space-y-2.5 hairline-t pt-4">
            {r.breakdown.map((x) => (
              <div key={x.key} className="grid grid-cols-[88px_minmax(0,1fr)_44px] items-center gap-3 text-[13px]">
                <span className="text-muted">{x.label}</span>
                <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-brand transition-[width] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ width: `${(x.pts / x.max) * 100}%` }} />
                </div>
                <span className="num text-end text-text">{x.pts}/{x.max}</span>
              </div>
            ))}
          </div>
        </Card>

        <div className="min-w-0 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 animate-fade-up [animation-delay:80ms]">
            <Stat label="דירוג בגוגל" value={<span className="inline-flex items-baseline gap-1">{fmt(b.rating, 1)}<span className="text-[15px] text-[#FBBF24]">★</span></span>} />
            <Stat label="ביקורות" value={fmt(b.reviewCount)} />
            <Stat label="ממתינות למענה" value={r.pendingReplies ?? '—'} tone={r.pendingReplies ? 'bad' : undefined} sub={r.pendingReplies == null ? 'נבדק אחרי חיבור הפרופיל' : undefined} />
            <Stat label="מיקום באזור" value={`#${rank}`} sub={`מתוך ${rows.length} עסקים`} tone={rank > 1 ? 'warn' : undefined} />
          </div>

          <Card className="overflow-hidden animate-fade-up [animation-delay:140ms]">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5">
              <div className="t-h3">אתה מול המתחרים באזור</div>
              <div className="text-[12px] text-faint">{[b.category, b.city].filter(Boolean).join(' · ')}{r.mode === 'live' && ' · נתונים: Google Maps'}</div>
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[460px] text-[14px]">
                <thead>
                  <tr className="text-[12px] text-faint">
                    <th className="px-5 py-2 text-start font-medium">עסק</th>
                    <th className="px-3 py-2 text-start font-medium">דירוג</th>
                    <th className="px-3 py-2 text-start font-medium">ביקורות</th>
                    <th className="px-5 py-2 text-end font-medium">פער ממך</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((x, i) => {
                    const gap = x.me ? null : Math.round((x.rating - b.rating) * 10) / 10
                    return (
                      <tr key={x.name + i} className={cx('hairline-t', x.me && 'bg-brand/[0.07]')}>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="num w-4 text-faint">{i + 1}</span>
                            <span className="truncate font-medium text-white">{x.name}</span>
                            {x.me && <Badge tone="brand">אתה</Badge>}
                          </div>
                        </td>
                        <td className="px-3 py-3"><span className="inline-flex items-center gap-2"><span className="num font-medium text-white">{fmt(x.rating, 1)}</span><Stars value={x.rating} size={11} /></span></td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="num w-9 text-text">{fmt(x.reviewCount)}</span>
                            <div className="hidden h-1 w-16 overflow-hidden rounded-full bg-white/[0.06] sm:block"><div className={cx('h-full rounded-full', x.me ? 'bg-brand' : 'bg-white/25')} style={{ width: `${(x.reviewCount / maxCount) * 100}%` }} /></div>
                          </div>
                        </td>
                        <td className="num px-5 py-3 text-end">
                          {x.me ? <span className="text-faint">—</span> : gap > 0 ? <span className="text-bad-soft">{gap.toFixed(1)}★ מעליך</span> : gap < 0 ? <span className="text-mint-2">{Math.abs(gap).toFixed(1)}★ מתחתיך</span> : <span className="text-muted">שווה</span>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>

      {r.insights?.length > 0 && (
        <div className="grid gap-4 md:grid-cols-3">
          {r.insights.map((ins, i) => {
            const [Ico, color] = TONE_ICON[ins.tone] || TONE_ICON.warn
            return (
              <Card key={i} className="p-5 animate-fade-up" style={{ animationDelay: `${200 + i * 60}ms` }}>
                <Ico size={18} className={color} />
                <div className="mt-3 text-[15.5px] font-semibold leading-snug text-white">{ins.title}</div>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{ins.text}</p>
              </Card>
            )
          })}
        </div>
      )}

      {r.reviews?.length > 0 && (
        <Card className="p-5 sm:p-6 animate-fade-up [animation-delay:260ms]">
          <div className="mb-5">
            <div className="t-h3">ככה Repli עונה לביקורות שלך</div>
            <div className="mt-1 text-[13.5px] text-muted">תגובות שנוצרו עכשיו לביקורות האחרונות. העתיקו והדביקו בגוגל.</div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {r.reviews.slice(0, 2).map((rv, i) => (
              <ReviewReply key={i} review={rv} businessName={b.name} category={b.category} openUrl={openUrl} delay={300 + i * 900} />
            ))}
          </div>
        </Card>
      )}

      <Card className="flex flex-col items-start justify-between gap-5 p-6 animate-fade-up [animation-delay:320ms] sm:flex-row sm:items-center sm:p-7">
        <div>
          <div className="text-[20px] font-semibold tracking-[-0.01em] text-white">ככה זה ייראה כל יום, אוטומטית.</div>
          <p className="mt-1 text-[14.5px] text-muted">התראה על כל ביקורת חדשה, תגובה מוכנה בלחיצה, איסוף ביקורות ומעקב מתחרים.</p>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row">
          <Button variant="ghost" size="lg" onClick={() => onPricing()}>לכל המסלולים</Button>
          <Button variant="primary" size="lg" onClick={() => onPricing('trial')}>14 יום ב-49 ₪ <Icon.arrow size={16} /></Button>
        </div>
      </Card>
    </div>
  )
}
