import { useState } from 'react'
import { Button, Checkbox, Icon } from './ui.jsx'
import { cx } from '../lib/utils.js'

/**
 * עמוד הדירוג שהלקוח של העסק רואה אחרי סריקת ה-QR.
 * תואם למדיניות גוגל: כל לקוח, בכל דירוג, מקבל גישה שווה לפרסום ביקורת בגוגל.
 * המשוב הפרטי הוא ערוץ נוסף לבעל העסק, לא מסנן שחוסם ביקורות שליליות.
 */
export default function ReviewFlow({ businessName = 'העסק', googleUrl, onSubmit, onGoogle, preview = false }) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [stage, setStage] = useState('rate') // rate | after | private | thanks
  const [text, setText] = useState('')
  const [contact, setContact] = useState('')
  const [consent, setConsent] = useState(false)
  const [sending, setSending] = useState(false)

  const choose = (v) => { setRating(v); setTimeout(() => setStage('after'), 180) }
  const happy = rating >= 4

  const google = () => {
    onGoogle?.(rating)
    if (googleUrl && !preview) window.open(googleUrl, '_blank', 'noopener')
    setStage('thanks')
  }

  const send = async (e) => {
    e.preventDefault()
    setSending(true)
    try { await onSubmit?.({ rating, text: text.trim().slice(0, 1500), contact: consent ? contact.trim().slice(0, 80) : '' }) } finally {
      setSending(false)
      setStage('thanks')
    }
  }

  const reset = () => { setRating(0); setStage('rate'); setText(''); setContact(''); setConsent(false) }

  return (
    <div className="flex min-h-full flex-col text-center">
      <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl border border-white/[0.1] bg-white/[0.04] text-[22px] font-semibold text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
        {businessName.trim().charAt(0)}
      </div>
      <div className="text-[13px] text-muted">{businessName}</div>

      {stage === 'rate' && (
        <div className="animate-fade-up">
          <h3 className="mt-2 text-[22px] font-semibold leading-tight tracking-[-0.01em] text-white">איך הייתה החוויה שלך?</h3>
          <p className="mt-1.5 text-[14px] text-muted">לוקח 5 שניות. זה עוזר לנו להשתפר.</p>
          <div className="mt-6 flex justify-center gap-1.5" dir="ltr" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="דירוג">
            {[1, 2, 3, 4, 5].map((v) => (
              <button key={v} type="button" role="radio" aria-checked={rating === v} aria-label={`${v} כוכבים`}
                onMouseEnter={() => setHover(v)} onClick={() => choose(v)}
                className="press grid size-12 place-items-center rounded-xl hover:bg-white/5">
                <svg width="34" height="34" viewBox="0 0 20 20" className="transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ transform: (hover || rating) >= v ? 'scale(1.08)' : 'scale(1)' }}>
                  <path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" fill={(hover || rating) >= v ? '#FBBF24' : 'rgba(255,255,255,0.12)'} style={{ transition: 'fill 180ms cubic-bezier(0.16,1,0.3,1)' }} />
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}

      {stage === 'after' && (
        <div className="animate-fade-up">
          <h3 className="mt-2 text-[22px] font-semibold leading-tight tracking-[-0.01em] text-white">{happy ? 'איזה כיף לשמוע' : 'תודה על הכנות'}</h3>
          <p className="mx-auto mt-2 max-w-xs text-[14px] leading-relaxed text-muted">
            {happy ? 'ביקורת בגוגל עוזרת לעסק קטן יותר מכל פרסומת.' : 'נשמח לשמוע מה קרה. אפשר לכתוב לבעל העסק ישירות, ואפשר גם לפרסם ביקורת בגוגל.'}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            {happy ? (
              <>
                <Button size="lg" variant="mint" onClick={google}>כתבו ביקורת בגוגל</Button>
                <Button size="md" variant="subtle" onClick={() => setStage('private')}>יש לי גם הערה לבעל העסק</Button>
              </>
            ) : (
              <>
                <Button size="lg" variant="primary" onClick={() => setStage('private')}>כתבו לבעל העסק</Button>
                <Button size="lg" variant="ghost" onClick={google}>כתבו ביקורת בגוגל</Button>
              </>
            )}
          </div>
          <button onClick={reset} className="mt-4 text-[12px] text-faint underline underline-offset-2 hover:text-muted">שינוי דירוג</button>
        </div>
      )}

      {stage === 'private' && (
        <form onSubmit={send} className="animate-fade-up text-start">
          <h3 className="mt-2 text-center text-[20px] font-semibold text-white">הודעה ישירה לבעל העסק</h3>
          <textarea required value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={1500}
            placeholder="מה היה טוב, מה היה פחות…" className="field mt-4 resize-none" />
          <div className="mt-3 space-y-3">
            <Checkbox checked={consent} onChange={setConsent}>אני רוצה שיחזרו אליי בנוגע להודעה הזו</Checkbox>
            {consent && <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="טלפון או אימייל" className="field" />}
          </div>
          <Button type="submit" size="lg" className="mt-4 w-full" loading={sending}>שליחה</Button>
          <button type="button" onClick={google} className="mt-3 block w-full text-center text-[13px] text-muted underline underline-offset-2 hover:text-white">מעדיפים לפרסם בגוגל? לחצו כאן</button>
        </form>
      )}

      {stage === 'thanks' && (
        <div className="animate-fade-up">
          <div className="mx-auto mt-4 grid size-14 place-items-center rounded-full border border-mint/25 bg-mint/10 text-mint">
            <Icon.check size={26} />
          </div>
          <h3 className="mt-4 text-[22px] font-semibold text-white">תודה רבה</h3>
          <p className="mt-1.5 text-[14px] text-muted">{preview ? 'בתצוגה המקדימה לא נפתח קישור אמיתי.' : 'הפידבק שלך הגיע לבעל העסק.'}</p>
          {preview && <button onClick={reset} className="mt-5 text-[13px] text-[#A5B4FC] underline underline-offset-2">להתחיל שוב</button>}
        </div>
      )}

      <div className={cx('mt-auto pt-6 text-[11px] text-faint', preview && 'opacity-80')} dir="ltr">Powered by Repli</div>
    </div>
  )
}
