import { useState } from 'react'
import ReviewFlow from './ReviewFlow.jsx'
import { Badge, Card, Icon, SectionTitle, Stars, useToast } from './ui.jsx'
import { store } from '../lib/store.js'
import { copyText, cx } from '../lib/utils.js'

function CellHead({ icon: Ico, title, text }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-[13px] font-medium text-muted"><Ico size={16} className="text-brand-soft" />{title}</div>
      <p className="mt-2.5 max-w-md text-[19px] font-semibold leading-snug tracking-[-0.01em] text-white">{text}</p>
    </div>
  )
}

const SAMPLE_REPLY = 'אבי, תודה שכתבת ואנחנו מצטערים על ההמתנה. זה לא הסטנדרט שלנו. נשמח אם תיצור איתנו קשר ישירות כדי שנוכל לתקן.'

function ReplyCell() {
  const [copied, setCopied] = useState(false)
  const toast = useToast()
  const copy = async () => {
    if (await copyText(SAMPLE_REPLY)) { setCopied(true); toast('התגובה הועתקה'); setTimeout(() => setCopied(false), 1600) }
  }
  return (
    <Card className="lift flex flex-col justify-between gap-8 p-6 sm:p-7 md:col-span-4">
      <CellHead icon={Icon.chat} title="מענה AI לכל ביקורת" text="כל ביקורת חדשה מגיעה עם תגובה מוכנה בעברית, בטון של העסק שלך." />
      <div className="inset rounded-xl p-4">
        <div className="flex items-center gap-2.5">
          <div className="grid size-7 place-items-center rounded-full bg-bad/12 text-[12px] font-semibold text-bad-soft">א</div>
          <span className="text-[13.5px] font-medium text-white">אבי כהן</span>
          <Stars value={2} size={11} />
          <span className="text-[12px] text-faint">לפני שעה</span>
        </div>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">חיכיתי כמעט 40 דקות אחרי השעה שנקבעה, ואף אחד לא עדכן.</p>
        <div className="mt-3 rounded-lg border border-brand/20 bg-brand/[0.06] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-brand-soft"><Icon.spark size={14} /> תגובת Repli</span>
            <button onClick={copy} className="press inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] text-muted hover:bg-white/[0.06] hover:text-white">
              {copied ? <Icon.check size={14} className="text-mint" /> : <Icon.copy size={14} />}{copied ? 'הועתק' : 'העתק'}
            </button>
          </div>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-text">{SAMPLE_REPLY}</p>
        </div>
      </div>
    </Card>
  )
}

function AlertCell() {
  const items = [
    { t: 'ביקורת חדשה · 2★', s: 'אבי כהן: "חיכיתי כמעט 40 דקות…"', time: 'עכשיו', bad: true },
    { t: 'ביקורת חדשה · 5★', s: 'נועה ל.: "הכי מקצועיים באזור"', time: '09:41' },
    { t: 'דוח שבועי מוכן', s: 'הדירוג עלה ל-4.7', time: 'א׳' },
  ]
  return (
    <Card className="lift flex flex-col justify-between gap-8 p-6 sm:p-7 md:col-span-2">
      <CellHead icon={Icon.bell} title="התראות בזמן אמת" text="יודעים על כל ביקורת דקה אחרי שנכתבה." />
      <div className="relative space-y-2">
        {items.map((n, i) => (
          <div key={i} className={cx('inset flex items-start gap-3 rounded-xl p-3', i === 2 && 'opacity-60')}>
            <img src="/logo-mark.png" alt="" className="mt-0.5 h-4 w-auto" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-[12.5px]"><span className={cx('font-medium', n.bad ? 'text-bad-soft' : 'text-white')}>{n.t}</span><span className="num text-faint">{n.time}</span></div>
              <div className="truncate text-[12.5px] text-muted">{n.s}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

function QrCell() {
  // QR דקורטיבי (לא סריק) — מטריצה דטרמיניסטית
  const N = 21
  const on = (x, y) => {
    const finder = (fx, fy) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7 && (x === fx || x === fx + 6 || y === fy || y === fy + 6 || (x >= fx + 2 && x <= fx + 4 && y >= fy + 2 && y <= fy + 4))
    if (finder(0, 0) || finder(N - 7, 0) || finder(0, N - 7)) return true
    if ((x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9)) return false
    return ((x * 7 + y * 13 + x * y) % 5) < 2
  }
  return (
    <Card className="lift flex flex-col justify-between gap-8 p-6 sm:p-7 md:col-span-2">
      <CellHead icon={Icon.qr} title="QR לאיסוף ביקורות" text="מהקופה לטופס הביקורת בגוגל, תוך 5 שניות." />
      <div className="flex items-end justify-between gap-4">
        <svg viewBox={`0 0 ${N} ${N}`} className="size-24 rounded-lg bg-white p-1.5" shapeRendering="crispEdges" aria-hidden>
          {Array.from({ length: N * N }, (_, k) => { const x = k % N, y = Math.floor(k / N); return on(x, y) ? <rect key={k} x={x} y={y} width="1" height="1" fill="#0B1020" /> : null })}
        </svg>
        <div className="text-start">
          <div className="num text-[34px] font-semibold leading-none tracking-[-0.02em] text-white">5<span className="text-[16px] text-muted"> שנ׳</span></div>
          <div className="mt-1.5 text-[12.5px] text-muted">משוב פרטי לבעל העסק<br />בלי לחסום אף לקוח</div>
        </div>
      </div>
    </Card>
  )
}

function RadarCell() {
  const rows = [
    { n: 'ליאת עיצוב שיער', r: 4.8, c: 212 },
    { n: 'מספרת גל', r: 4.7, c: 148, me: true },
    { n: 'סטודיו מור', r: 4.5, c: 96 },
    { n: 'Barber House', r: 4.3, c: 171 },
  ]
  return (
    <Card className="lift flex flex-col justify-between gap-8 p-6 sm:p-7 md:col-span-4">
      <CellHead icon={Icon.trend} title="רדאר מתחרים ודוח חי" text="רואים איפה אתה עומד מול 3 המתחרים הקרובים, בקישור פרטי שמתעדכן כל הזמן." />
      <div className="inset rounded-xl p-4">
        <div className="mb-3 flex items-center justify-between text-[12px] text-faint"><span>מספרות · חולון · רדיוס 3 ק״מ</span><Badge tone="mint">#2 → עולה</Badge></div>
        <div className="space-y-2.5">
          {rows.map((x) => (
            <div key={x.n} className="grid grid-cols-[minmax(0,130px)_minmax(0,1fr)_76px] items-center gap-3 text-[13px]">
              <span className={cx('truncate', x.me ? 'font-medium text-white' : 'text-muted')}>{x.n}</span>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]"><div className={cx('h-full rounded-full', x.me ? 'bg-brand' : 'bg-white/20')} style={{ width: `${((x.r - 3.5) / 1.5) * 100}%` }} /></div>
              <span className="num text-end text-text">{x.r.toFixed(1)}★ · {x.c}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}

export default function Features() {
  return (
    <section id="features" className="scroll-mt-20 px-5 py-24 sm:py-32">
      <SectionTitle eyebrow="מה מקבלים" title="המוניטין שלך, מנוהל ברקע" sub="Repli עוקב אחרי הביקורות, מנסח את התגובות ומזכיר לך מתי לפעול. אתה רק מאשר." />

      <div className="mx-auto mt-16 grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-6">
        <ReplyCell />
        <AlertCell />
        <QrCell />
        <RadarCell />
      </div>
      <p className="mx-auto mt-4 max-w-6xl text-[12px] text-faint">שמות ונתונים בדוגמאות הם להמחשה בלבד.</p>

      <div className="mx-auto mt-28 grid max-w-5xl items-center gap-14 md:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <SectionTitle align="start" eyebrow="נסו בעצמכם" title="מה הלקוח שלך רואה אחרי סריקת ה-QR" sub="לקוח מרוצה מגיע ישר לטופס הביקורת בגוגל. לקוח עם הערה יכול לכתוב לכם בפרטיות, ובאותו מסך הוא רואה גם את האפשרות לפרסם בגוגל." />
          <div className="mt-8 flex gap-3 hairline-t pt-6">
            <Icon.shield size={20} className="mt-0.5 text-mint" />
            <p className="text-[14px] leading-relaxed text-muted"><span className="font-medium text-white">תואם למדיניות של גוגל.</span> גוגל אוסרת לחסום לקוחות לא מרוצים מלפרסם (Review Gating). ב-Repli כל לקוח מקבל אפשרות שווה לפרסם, והפרופיל שלך נשאר מוגן.</p>
          </div>
        </div>

        <div className="relative mx-auto w-[300px]">
          <div className="absolute -inset-16 rounded-full bg-brand/10 blur-3xl" aria-hidden />
          <div className="relative rounded-[46px] border border-white/[0.1] bg-[#05070F] p-2.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_40px_80px_-30px_rgba(0,0,0,0.9)]">
            <div className="absolute left-1/2 top-[18px] z-10 h-[22px] w-[88px] -translate-x-1/2 rounded-full bg-black" aria-hidden />
            <div className="h-[560px] overflow-y-auto rounded-[38px] bg-card px-5 pb-5 pt-14">
              <ReviewFlow preview businessName="מספרת גל" onSubmit={() => store.trackEvent('qr_preview_feedback')} onGoogle={() => store.trackEvent('qr_preview_google')} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
