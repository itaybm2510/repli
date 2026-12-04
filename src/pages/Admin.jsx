import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Button, Card, Icon, Logo, Modal, Spinner, useToast } from '../components/ui.jsx'
import { store, STORE_MODE } from '../lib/store.js'
import { generateReply, getConfigStatus, notify, refreshPlace } from '../lib/api.js'
import { copyText, cx, dateStr, fmt, randomId, relTime, slugify } from '../lib/utils.js'
import { DEMO_ADMIN_PASSWORD } from '../config.js'

const TABS = [
  ['overview', 'משפך'],
  ['scans', 'סריקות'],
  ['reports', 'דוחות'],
  ['customers', 'לקוחות'],
  ['feedback', 'משובי QR'],
  ['settings', 'הגדרות'],
]
const RANGES = [['7', '7 ימים'], ['30', '30 יום'], ['all', 'הכול']]
const origin = () => window.location.origin

/* ───────────── Login ───────────── */
function Login() {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErr('')
    try { await store.login(email, pw) } catch (ex) { setErr(ex.message?.includes('auth/') ? 'אימייל או סיסמה שגויים' : ex.message) } finally { setBusy(false) }
  }
  return (
    <div className="grid min-h-dvh place-items-center px-5">
      <Card className="w-full max-w-sm p-7">
        <Logo size={24} />
        <h1 className="mt-6 text-xl font-semibold">כניסת ניהול</h1>
        <form onSubmit={submit} className="mt-5 space-y-3">
          {STORE_MODE === 'firebase' && <input className="field" type="email" placeholder="אימייל" value={email} onChange={(e) => setEmail(e.target.value)} required dir="ltr" />}
          <input className="field" type="password" placeholder="סיסמה" value={pw} onChange={(e) => setPw(e.target.value)} required dir="ltr" />
          {err && <div className="text-[13px] text-[#FB7185]">{err}</div>}
          <Button type="submit" className="w-full" loading={busy}>כניסה</Button>
        </form>
        {STORE_MODE === 'local' && <p className="mt-4 text-[12px] leading-relaxed text-faint">מצב הדגמה מקומי (Firebase לא מוגדר). סיסמה: <code className="text-muted">{DEMO_ADMIN_PASSWORD}</code></p>}
      </Card>
    </div>
  )
}

/* ───────────── Helpers ───────────── */
function Kpi({ label, value, sub }) {
  return (
    <Card className="p-4">
      <div className="text-[12px] text-muted">{label}</div>
      <div className="num mt-1.5 text-[28px] font-semibold leading-none tracking-[-0.02em] text-white">{value}</div>
      {sub && <div className="mt-1.5 text-[12px] text-faint">{sub}</div>}
    </Card>
  )
}
const pct = (a, b) => (b ? `${fmt((a / b) * 100, 1)}%` : '—')

async function buildReport(scan, { note = '' } = {}) {
  const reviews = []
  for (const rv of (scan.reviews || []).slice(0, 4)) {
    const { text } = await generateReply({ businessName: scan.business.name, category: scan.business.category, review: rv })
    reviews.push({ ...rv, reply: text })
  }
  const id = randomId(10)
  const now = Date.now()
  await store.setReport(id, {
    createdAt: now,
    updatedAt: now,
    scanId: scan.id || null,
    mode: scan.mode,
    business: scan.business,
    competitors: scan.competitors || [],
    score: scan.score ?? null,
    history: [{ ts: scan.ts || now, rating: scan.business.rating, reviewCount: scan.business.reviewCount, score: scan.score ?? null }],
    reviews,
    note,
    isClient: false,
  })
  if (scan.id) await store.updateScan(scan.id, { reportId: id })
  return id
}

function ShareBox({ url, title }) {
  const toast = useToast()
  const wa = `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-xl bg-ink-2 p-3 hairline">
        <code className="min-w-0 flex-1 truncate text-[13px] text-white/90" dir="ltr">{url}</code>
        <Button size="sm" onClick={async () => { await copyText(url); toast('הקישור הועתק') }}><Icon.copy size={15} /> העתק</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="mint" href={wa} target="_blank" rel="noopener">שליחה בוואטסאפ</Button>
        <Button size="sm" variant="ghost" href={url} target="_blank" rel="noopener">פתיחה <Icon.external size={15} /></Button>
        <Button size="sm" variant="ghost" onClick={async () => { await copyText(`${title}\n${url}`); toast('הטקסט הועתק לאינסטגרם') }}>העתק לאינסטגרם</Button>
      </div>
    </div>
  )
}

/* ───────────── Tabs ───────────── */
function Overview({ data, range }) {
  const since = range === 'all' ? 0 : Date.now() - Number(range) * 864e5
  const ev = data.events.filter((e) => e.ts >= since)
  const count = (t) => ev.filter((e) => e.type === t).length
  const steps = [
    ['כניסות לאתר', count('visit')],
    ['סריקות', count('scan')],
    ['העתקת תגובת AI', count('reply_copy')],
    ['לחיצה על מסלול', count('pricing_click')],
    ['הרשמות', count('signup')],
  ]
  const top = steps[0][1] || 1
  const signups = data.signups.filter((s) => s.ts >= since)
  const mrr = data.signups.filter((s) => s.status === 'active').reduce((sum, s) => sum + (s.plan === 'trial' ? 249 : Number(s.price) || 0), 0)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="סריקות" value={fmt(count('scan'))} sub={`המרה מכניסה ${pct(count('scan'), count('visit'))}`} />
        <Kpi label="הרשמות" value={fmt(signups.length)} sub={`המרה מסריקה ${pct(signups.length, count('scan'))}`} />
        <Kpi label="צפיות בדוחות" value={fmt(count('report_view'))} sub="קישורים אישיים שנפתחו" />
        <Kpi label="MRR (לקוחות פעילים)" value={`${fmt(mrr)} ₪`} sub={`${data.signups.filter((s) => s.status === 'active').length} פעילים`} />
      </div>
      <Card className="p-5">
        <div className="mb-4 font-semibold">משפך המרה</div>
        <div className="space-y-3">
          {steps.map(([label, n], i) => (
            <div key={label}>
              <div className="mb-1.5 flex items-center justify-between text-[13.5px]">
                <span>{label}</span>
                <span className="num text-muted">{fmt(n)}{i > 0 && <span className="ms-2 text-faint">({pct(n, steps[i - 1][1])} מהשלב הקודם)</span>}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.05]">
                <div className="h-full rounded-full bg-brand transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ width: `${Math.max(2, (n / top) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card className="p-5">
        <div className="mb-3 font-semibold">פעילות אחרונה</div>
        <ul className="divide-y divide-white/[0.06] text-[13.5px]">
          {[...ev].sort((a, b) => b.ts - a.ts).slice(0, 12).map((e) => (
            <li key={e.id} className="flex items-center justify-between py-2"><span>{e.type}{e.biz ? ` · ${e.biz}` : ''}{e.plan ? ` · ${e.plan}` : ''}</span><span className="text-faint">{relTime(e.ts)}</span></li>
          ))}
          {!ev.length && <li className="py-4 text-center text-faint">אין עדיין פעילות בטווח הזה</li>}
        </ul>
      </Card>
    </div>
  )
}

function Scans({ data, reload }) {
  const [filter, setFilter] = useState('')
  const [busy, setBusy] = useState(null)
  const [share, setShare] = useState(null)
  const [open, setOpen] = useState(null)
  const toast = useToast()
  const rows = data.scans
    .filter((s) => !filter || s.query?.includes(filter) || s.business?.name?.includes(filter))
    .sort((a, b) => b.ts - a.ts)

  const makeReport = async (s) => {
    setBusy(s.id)
    try {
      const id = await buildReport(s)
      setShare({ url: `${origin()}/?report=${id}`, title: `דוח המוניטין של ${s.business.name} מוכן 👇` })
      reload()
    } catch { toast('יצירת הדוח נכשלה', 'bad') } finally { setBusy(null) }
  }
  const makeQr = async (s) => {
    const slug = slugify(s.business.name)
    await store.setBusiness(slug, { name: s.business.name, placeId: s.business.placeId || null, reviewUrl: s.business.reviewUrl || null, mapsUrl: s.business.mapsUrl || null, createdAt: Date.now() })
    const url = `${origin()}/?r=${slug}`
    setShare({ url, title: `עמוד הביקורות של ${s.business.name}`, qr: true })
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="font-bold">כל הסריקות <span className="num text-muted">({rows.length})</span></div>
        <input className="field !h-10 !w-64 !py-2" placeholder="חיפוש עסק…" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-[13.5px]">
          <thead><tr className="text-[12px] text-faint">{['תאריך', 'עסק', 'עיר', 'ציון', 'דירוג', 'ביקורות', 'מקור', ''].map((h) => <th key={h} className="px-4 py-2 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((s) => (
              <FragmentRow key={s.id} s={s} open={open === s.id} onToggle={() => setOpen(open === s.id ? null : s.id)}
                actions={(
                  <div className="flex justify-end gap-1.5">
                    <Button size="sm" variant="primary" loading={busy === s.id} onClick={() => makeReport(s)}>הפק קישור דו״ח</Button>
                    <Button size="sm" variant="ghost" onClick={() => makeQr(s)}>QR</Button>
                  </div>
                )} />
            ))}
            {!rows.length && <tr><td colSpan="8" className="py-10 text-center text-faint">אין סריקות עדיין</td></tr>}
          </tbody>
        </table>
      </div>
      <Modal open={Boolean(share)} onClose={() => setShare(null)} title={share?.qr ? 'עמוד QR לעסק' : 'הקישור האישי מוכן'}>
        {share && (
          <div className="space-y-4">
            {share.qr && (
              <div className="mx-auto w-fit rounded-2xl bg-white p-3">
                <img alt="QR" width="200" height="200" src={`https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=0&data=${encodeURIComponent(share.url)}`} />
              </div>
            )}
            <ShareBox url={share.url} title={share.title} />
          </div>
        )}
      </Modal>
    </Card>
  )
}

function FragmentRow({ s, open, onToggle, actions }) {
  const b = s.business || {}
  return (
    <>
      <tr className="hairline-t hover:bg-white/[0.02]">
        <td className="px-4 py-3 text-muted">{dateStr(s.ts)}<div className="text-[11px] text-faint">{relTime(s.ts)}</div></td>
        <td className="px-4 py-3"><button onClick={onToggle} className="text-start font-medium hover:text-[#A5B4FC]">{b.name || s.query}</button>{s.reportId && <Badge tone="mint" className="ms-2">דוח נשלח</Badge>}</td>
        <td className="px-4 py-3 text-muted">{b.city || '—'}</td>
        <td className="px-4 py-3 num font-semibold">{s.score ?? '—'}</td>
        <td className="px-4 py-3 num">{fmt(b.rating, 1)}★</td>
        <td className="px-4 py-3 num">{fmt(b.reviewCount)}</td>
        <td className="px-4 py-3"><Badge tone={s.mode === 'live' ? 'mint' : 'warn'}>{s.mode === 'live' ? 'Google' : 'הדגמה'}</Badge></td>
        <td className="px-4 py-3">{actions}</td>
      </tr>
      {open && (
        <tr className="bg-white/[0.015]">
          <td colSpan="8" className="px-4 py-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <div className="mb-2 text-[12px] font-semibold text-muted">השוואת מתחרים</div>
                {(s.competitors || []).map((c) => (
                  <div key={c.name} className="flex justify-between py-1 text-[13px]"><span>{c.name}</span><span className="num text-muted">{fmt(c.rating, 1)}★ · {fmt(c.reviewCount)}</span></div>
                ))}
              </div>
              <div>
                <div className="mb-2 text-[12px] font-semibold text-muted">ביקורות אחרונות</div>
                {(s.reviews || []).slice(0, 3).map((r, i) => <p key={i} className="py-1 text-[13px] text-white/80">{r.rating}★ · {r.text?.slice(0, 110)}…</p>)}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

function Reports({ data, reload }) {
  const toast = useToast()
  const [busy, setBusy] = useState(null)
  const [share, setShare] = useState(null)
  const rows = [...data.reports].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
  const views = (id) => data.events.filter((e) => e.type === 'report_view' && e.reportId === id).length

  const refresh = async (r) => {
    if (!r.business?.placeId) return toast('אין placeId (דוח הדגמה) — אי אפשר לרענן', 'bad')
    setBusy(r.id)
    try {
      const fresh = await refreshPlace(r.business.placeId)
      const history = [...(r.history || []), { ts: Date.now(), rating: fresh.business.rating, reviewCount: fresh.business.reviewCount, score: fresh.score }]
      await store.updateReport(r.id, { business: { ...r.business, ...fresh.business }, competitors: fresh.competitors, score: fresh.score, history, updatedAt: Date.now() })
      toast('הנתונים עודכנו')
      reload()
    } catch { toast('הרענון נכשל (בדוק מפתח Google Places)', 'bad') } finally { setBusy(null) }
  }
  const toggleClient = async (r) => { await store.updateReport(r.id, { isClient: !r.isClient }); reload() }
  const editNote = async (r) => {
    const note = window.prompt('הערה אישית שתופיע בראש הדוח:', r.note || '')
    if (note == null) return
    await store.updateReport(r.id, { note }); reload()
  }

  return (
    <Card className="overflow-hidden">
      <div className="p-4 font-semibold">קישורי מעקב חיים <span className="num text-muted">({rows.length})</span></div>
      <div className="divide-y divide-white/[0.06]">
        {rows.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-medium">{r.business?.name}{r.isClient ? <Badge tone="mint">לקוח</Badge> : <Badge>ליד</Badge>}{r.mode === 'demo' && <Badge tone="warn">הדגמה</Badge>}</div>
              <div className="text-[12px] text-faint">עודכן {relTime(r.updatedAt || r.createdAt)} · {views(r.id)} צפיות · {(r.history || []).length} נקודות בגרף</div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" variant="primary" onClick={() => setShare({ url: `${origin()}/?report=${r.id}`, title: `דוח המוניטין של ${r.business?.name} 👇` })}>שיתוף</Button>
              <Button size="sm" variant="ghost" loading={busy === r.id} onClick={() => refresh(r)}>רענון נתונים</Button>
              <Button size="sm" variant="ghost" onClick={() => editNote(r)}>הערה</Button>
              <Button size="sm" variant="subtle" onClick={() => toggleClient(r)}>{r.isClient ? 'סמן כליד' : 'סמן כלקוח'}</Button>
            </div>
          </div>
        ))}
        {!rows.length && <div className="py-10 text-center text-faint">עוד לא הופקו דוחות. הפיקו דוח מלשונית "סריקות".</div>}
      </div>
      <Modal open={Boolean(share)} onClose={() => setShare(null)} title="שיתוף הדוח">{share && <ShareBox url={share.url} title={share.title} />}</Modal>
    </Card>
  )
}

function Customers({ data, reload }) {
  const setStatus = async (s, status) => { await store.update(`signups/${s.id}`, { status }); reload() }
  const setCancel = async (c, status) => { await store.update(`cancellations/${c.id}`, { status, handledAt: Date.now() }); reload() }
  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <div className="p-4 font-semibold">הרשמות <span className="num text-muted">({data.signups.length})</span></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13.5px]">
            <thead><tr className="text-[12px] text-faint">{['תאריך', 'שם', 'עסק', 'טלפון', 'מסלול', 'דיוור', 'סטטוס'].map((h) => <th key={h} className="px-4 py-2 text-start font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {[...data.signups].sort((a, b) => b.ts - a.ts).map((s) => (
                <tr key={s.id} className="hairline-t">
                  <td className="px-4 py-3 text-muted">{dateStr(s.ts)}</td>
                  <td className="px-4 py-3 font-medium">{s.name}</td>
                  <td className="px-4 py-3">{s.business}</td>
                  <td className="px-4 py-3" dir="ltr"><a href={`https://wa.me/972${String(s.phone).replace(/\D/g, '').replace(/^0/, '')}`} target="_blank" rel="noopener" className="text-[#A5B4FC] hover:underline">{s.phone}</a></td>
                  <td className="px-4 py-3"><Badge tone="brand">{s.plan}</Badge></td>
                  <td className="px-4 py-3">{s.marketingConsent ? <Badge tone="mint">אישר</Badge> : <Badge>לא</Badge>}</td>
                  <td className="px-4 py-3">
                    <select value={s.status || 'new'} onChange={(e) => setStatus(s, e.target.value)} className="rounded-lg bg-ink-2 px-2 py-1 text-[13px] hairline">
                      <option value="new">חדש</option><option value="active">פעיל</option><option value="churned">בוטל</option>
                    </select>
                  </td>
                </tr>
              ))}
              {!data.signups.length && <tr><td colSpan="7" className="py-8 text-center text-faint">אין הרשמות עדיין</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
      <Card className="overflow-hidden">
        <div className="p-4 font-semibold">בקשות ביטול <span className="text-[12px] font-normal text-faint">· חובה לטפל תוך 3 ימי עסקים</span></div>
        <div className="divide-y divide-white/[0.06]">
          {[...data.cancellations].sort((a, b) => b.ts - a.ts).map((c) => {
            const late = c.status !== 'done' && Date.now() - c.ts > 2 * 864e5
            return (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13.5px]">
                <div><span className="font-medium">{c.name}</span> · {c.business} · <span dir="ltr">{c.contact}</span><div className="text-[12px] text-faint">{new Date(c.ts).toLocaleString('he-IL')}{c.reason ? ` · ${c.reason}` : ''}</div></div>
                <div className="flex items-center gap-2">
                  {late && <Badge tone="bad">דחוף</Badge>}
                  {c.status === 'done' ? <Badge tone="mint">טופל</Badge> : <Button size="sm" variant="mint" onClick={() => setCancel(c, 'done')}>סמן כבוטל בסליקה</Button>}
                </div>
              </div>
            )
          })}
          {!data.cancellations.length && <div className="py-8 text-center text-faint">אין בקשות ביטול</div>}
        </div>
      </Card>
    </div>
  )
}
function Feedback({ data }) {
  const items = []
  Object.entries(data.feedback || {}).forEach(([slug, list]) => Object.entries(list || {}).forEach(([id, f]) => items.push({ id, slug, ...f })))
  items.sort((a, b) => b.ts - a.ts)
  return (
    <Card className="overflow-hidden">
      <div className="p-4 font-semibold">משובים פרטיים מדפי QR <span className="num text-muted">({items.length})</span></div>
      <div className="divide-y divide-white/[0.06]">
        {items.map((f) => (
          <div key={f.id} className="px-4 py-3 text-[13.5px]">
            <div className="flex items-center justify-between"><span className="font-medium">{f.slug} · {f.rating}★</span><span className="text-[12px] text-faint">{relTime(f.ts)}</span></div>
            <p className="mt-1 text-white/85">{f.text}</p>
            {f.contact && <div className="mt-1 text-[12px] text-muted" dir="ltr">{f.contact}</div>}
          </div>
        ))}
        {!items.length && <div className="py-8 text-center text-faint">אין משובים עדיין</div>}
      </div>
    </Card>
  )
}

function Settings() {
  const [st, setSt] = useState(undefined)
  const toast = useToast()
  useEffect(() => { getConfigStatus().then(setSt) }, [])
  const keys = [
    ['googlePlaces', 'Google Places API', 'GOOGLE_PLACES_API_KEY', 'סריקות עם נתונים אמיתיים מגוגל'],
    ['anthropic', 'Anthropic (Claude)', 'ANTHROPIC_API_KEY', 'תגובות AI (עדיפות ראשונה)'],
    ['openai', 'OpenAI', 'OPENAI_API_KEY', 'תגובות AI (גיבוי)'],
    ['ntfy', 'ntfy.sh', 'NTFY_TOPIC', 'התראות Push אליכם'],
  ]
  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="font-bold">מפתחות API</div>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">מטעמי אבטחה המפתחות לא נשמרים בדפדפן או במסד הנתונים. הם מוגדרים כמשתני סביבה ב-Netlify (Site configuration → Environment variables) ונקראים רק בצד השרת. אחרי שינוי צריך לעשות Redeploy.</p>
        <div className="mt-4 divide-y divide-white/[0.06]">
          {keys.map(([k, name, env, use]) => (
            <div key={k} className="flex items-center justify-between gap-3 py-3">
              <div><div className="font-medium">{name}</div><div className="text-[12px] text-faint"><code dir="ltr">{env}</code> · {use}</div></div>
              {st === undefined ? <Spinner className="text-muted" /> : st === null ? <Badge tone="warn">שרת לא זמין</Badge> : st[k] ? <Badge tone="mint">מחובר</Badge> : <Badge tone="bad">חסר</Badge>}
            </div>
          ))}
          <div className="flex items-center justify-between gap-3 py-3">
            <div><div className="font-medium">Firebase</div><div className="text-[12px] text-faint"><code dir="ltr">VITE_FIREBASE_*</code> · מסד נתונים והתחברות אדמין</div></div>
            <Badge tone={STORE_MODE === 'firebase' ? 'mint' : 'warn'}>{STORE_MODE === 'firebase' ? 'מחובר' : 'מצב מקומי'}</Badge>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => { notify('✅ בדיקת ntfy מ-Repli', 'אם קיבלת את זה, ההתראות עובדות', 'white_check_mark'); toast('נשלחה התראת בדיקה') }}>שלח התראת בדיקה</Button>
        </div>
      </Card>
    </div>
  )
}

/* ───────────── Shell ───────────── */
export default function Admin() {
  const [user, setUser] = useState(undefined)
  const [tab, setTab] = useState('overview')
  const [range, setRange] = useState('30')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let unsub
    store.onAuth(setUser).then((u) => { unsub = u })
    return () => typeof unsub === 'function' && unsub()
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [scans, events, signups, cancellations, reports, fb] = await Promise.all([
        store.list('scans'), store.list('events'), store.list('signups'), store.list('cancellations'), store.list('reports'),
        store.list('feedback'),
      ])
      const feedback = Object.fromEntries(fb.map(({ id, ...rest }) => [id, rest]))
      setData({ scans, events, signups, cancellations, reports, feedback })
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { if (user) load() }, [user, load])

  const counts = useMemo(() => data && ({ scans: data.scans.length, reports: data.reports.length, customers: data.cancellations.filter((c) => c.status !== 'done').length }), [data])

  if (user === undefined) return <div className="grid min-h-dvh place-items-center"><Spinner className="size-6 text-brand" /></div>
  if (!user) return <Login />

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-ink/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-3"><Logo size={22} /><Badge tone="brand">Admin</Badge>{STORE_MODE === 'local' && <Badge tone="warn">מקומי</Badge>}</div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="subtle" onClick={load} loading={loading}>רענון</Button>
            <Button size="sm" variant="ghost" onClick={() => store.logout()}>יציאה</Button>
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 overflow-x-auto px-5">
          <nav className="flex gap-1" aria-label="לשוניות ניהול">
            {TABS.map(([k, label]) => (
              <button key={k} onClick={() => setTab(k)} className={cx('press relative whitespace-nowrap px-3 py-3 text-[14px]', tab === k ? 'text-white' : 'text-muted hover:text-white')}>
                {label}
                {counts?.[k] > 0 && <span className="num ms-1.5 rounded-full bg-white/[0.08] px-1.5 text-[11px]">{counts[k]}</span>}
                {tab === k && <span className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-brand" />}
              </button>
            ))}
          </nav>
          {tab === 'overview' && (
            <div className="flex shrink-0 gap-1 rounded-lg bg-white/[0.04] p-1">
              {RANGES.map(([k, l]) => <button key={k} onClick={() => setRange(k)} className={cx('press rounded-md px-2.5 py-1 text-[12.5px]', range === k ? 'bg-white/[0.1] text-white' : 'text-muted')}>{l}</button>)}
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-6">
        {!data ? <div className="py-20 text-center"><Spinner className="size-6 text-brand" /></div> : (
          <div key={tab} className="animate-fade-up">
            {tab === 'overview' && <Overview data={data} range={range} />}
            {tab === 'scans' && <Scans data={data} reload={load} />}
            {tab === 'reports' && <Reports data={data} reload={load} />}
            {tab === 'customers' && <Customers data={data} reload={load} />}
            {tab === 'feedback' && <Feedback data={data} />}
            {tab === 'settings' && <Settings />}
          </div>
        )}
      </main>
    </div>
  )
}
