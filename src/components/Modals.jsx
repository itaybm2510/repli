import { useState } from 'react'
import { Button, Checkbox, Modal, useToast } from './ui.jsx'
import { CHECKOUT, PLANS, TRIAL, LEGAL } from '../config.js'
import { store } from '../lib/store.js'
import { notify } from '../lib/api.js'

const PHONE_RE = /^0(5\d|[2-489]|7\d)-?\d{7}$/

export function SignupModal({ plan, onClose }) {
  const open = Boolean(plan)
  const isTrial = plan === 'trial'
  const p = isTrial ? PLANS.find((x) => x.id === TRIAL.convertsTo) : PLANS.find((x) => x.id === plan)
  const [f, setF] = useState({ name: '', business: '', phone: '', email: '' })
  const [terms, setTerms] = useState(false)
  const [marketing, setMarketing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  const close = () => { setDone(false); setErr(''); onClose() }

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    if (!PHONE_RE.test(f.phone.replace(/\s/g, ''))) return setErr('מספר הטלפון לא תקין')
    if (!terms) return setErr('יש לאשר את התקנון ומדיניות הפרטיות')
    setBusy(true)
    try {
      await store.saveSignup({
        ...f,
        plan,
        price: isTrial ? TRIAL.price : p.price,
        termsAccepted: true,
        termsVersion: LEGAL.updated,
        marketingConsent: marketing,
        marketingConsentTs: marketing ? Date.now() : null,
      })
      store.trackEvent('signup', { plan })
      notify(`💳 הרשמה חדשה (${isTrial ? 'ניסיון' : p.name})`, `${f.name} · ${f.business} · ${f.phone}`, 'moneybag')
      const url = CHECKOUT[plan]
      if (url) {
        const u = new URL(url)
        u.searchParams.set('full_name', f.name)
        u.searchParams.set('phone', f.phone)
        if (f.email) u.searchParams.set('email', f.email)
        window.location.href = u.toString()
        return
      }
      setDone(true)
    } catch {
      setErr('משהו השתבש. נסו שוב או כתבו לנו בוואטסאפ.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={close} title={done ? 'קיבלנו את הפרטים' : isTrial ? `14 יום של Pro ב-${TRIAL.price} ₪` : `מסלול ${p?.name}: ${p?.price} ₪ לחודש`}>
      {done ? (
        <div>
          <p className="text-[15px] leading-relaxed text-muted">נחזור אליך בהקדם עם קישור תשלום מאובטח ונחבר את הפרופיל שלך. האבחון הראשון מוכן כבר היום.</p>
          <Button className="mt-6 w-full" onClick={close}>סגירה</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <input className="field" placeholder="שם מלא" required value={f.name} onChange={set('name')} autoComplete="name" />
          <input className="field" placeholder="שם העסק בגוגל" required value={f.business} onChange={set('business')} />
          <input className="field" placeholder="טלפון נייד" required inputMode="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" dir="ltr" style={{ textAlign: 'right' }} />
          <input className="field" placeholder="אימייל (לחשבונית)" type="email" value={f.email} onChange={set('email')} autoComplete="email" dir="ltr" style={{ textAlign: 'right' }} />

          <div className="rounded-xl bg-white/[0.03] p-3.5 text-[12.5px] leading-relaxed text-muted">
            {isTrial
              ? <>תחויב/י ב-{TRIAL.price} ₪ היום. אחרי 14 יום המנוי ימשיך אוטומטית במסלול Pro ב-249 ₪ לחודש (כולל מע״מ). נשלח תזכורת 3 ימים לפני החיוב. ביטול בכל עת בקליק, דרך כפתור "ביטול מנוי" בתחתית האתר.</>
              : <>חיוב חודשי של {p?.price} ₪ (כולל מע״מ) בהוראת קבע. אין התחייבות, ואפשר לבטל בכל עת בקליק דרך כפתור "ביטול מנוי" בתחתית האתר.</>}
          </div>

          <div className="space-y-2.5 pt-1">
            <Checkbox checked={terms} onChange={setTerms} required>
              קראתי ואני מסכים/ה ל<a href="#terms" target="_blank" className="text-white underline underline-offset-2">תקנון</a> ול<a href="#privacy" target="_blank" className="text-white underline underline-offset-2">מדיניות הפרטיות</a>.
            </Checkbox>
            <Checkbox checked={marketing} onChange={setMarketing}>
              אשמח לקבל מ-Repli טיפים ועדכונים שיווקיים באימייל, ב-SMS ובוואטסאפ. אפשר להסיר את ההסכמה בכל עת. (לא חובה)
            </Checkbox>
          </div>

          {err && <div className="text-[13px] text-[#FB7185]" role="alert">{err}</div>}
          <Button type="submit" size="lg" variant={isTrial ? 'mint' : 'primary'} className="w-full" loading={busy}>
            {CHECKOUT[plan] ? 'המשך לתשלום מאובטח' : 'שלחו לי קישור תשלום'}
          </Button>
        </form>
      )}
    </Modal>
  )
}

export function CancelModal({ open, onClose }) {
  const [f, setF] = useState({ name: '', contact: '', business: '', reason: '' })
  const [busy, setBusy] = useState(false)
  const [ref, setRef] = useState(null)
  const toast = useToast()
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const close = () => { setRef(null); onClose() }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const id = await store.saveCancellation(f)
      notify('⚠️ בקשת ביטול מנוי', `${f.name} · ${f.business} · ${f.contact}`, 'warning')
      setRef({ id: String(id).slice(-8).toUpperCase(), ts: new Date() })
    } catch {
      toast('שליחת הבקשה נכשלה. נסו שוב או כתבו לנו במייל', 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={close} title={ref ? 'בקשת הביטול התקבלה' : 'ביטול מנוי'}>
      {ref ? (
        <div className="space-y-3 text-[14.5px] leading-relaxed text-muted">
          <p>הבקשה נרשמה ב-<b className="text-white">{ref.ts.toLocaleString('he-IL')}</b>. מספר אסמכתה: <b className="num text-white" dir="ltr">{ref.id}</b>.</p>
          <p>הביטול ייכנס לתוקף תוך 3 ימי עסקים לכל היותר, ומאותו מועד לא יבוצעו חיובים נוספים. אישור ביטול בכתב יישלח אליך.</p>
          <Button className="mt-3 w-full" onClick={close}>סגירה</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <p className="text-[14px] leading-relaxed text-muted">בלי שיחות שימור ובלי שאלות. ממלאים את הפרטים שאיתם נרשמת, והמנוי מבוטל.</p>
          <input className="field" placeholder="שם מלא" required value={f.name} onChange={set('name')} />
          <input className="field" placeholder="טלפון או אימייל שאיתם נרשמת" required value={f.contact} onChange={set('contact')} />
          <input className="field" placeholder="שם העסק" required value={f.business} onChange={set('business')} />
          <textarea className="field resize-none" rows={2} placeholder="סיבת הביטול (לא חובה)" value={f.reason} onChange={set('reason')} />
          <Button type="submit" variant="danger" size="lg" className="w-full" loading={busy}>ביטול המנוי</Button>
        </form>
      )}
    </Modal>
  )
}
