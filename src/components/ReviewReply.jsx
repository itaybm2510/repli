import { useEffect, useRef, useState } from 'react'
import { Badge, Button, Icon, Stars, useToast } from './ui.jsx'
import { generateReply } from '../lib/api.js'
import { store } from '../lib/store.js'
import { copyText, cx } from '../lib/utils.js'

function useTypewriter(text, speed = 14) {
  const [out, setOut] = useState('')
  useEffect(() => {
    if (!text) { setOut(''); return }
    let i = 0
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) { setOut(text); return }
    const id = setInterval(() => {
      i += 2
      setOut(text.slice(0, i))
      if (i >= text.length) clearInterval(id)
    }, speed)
    return () => clearInterval(id)
  }, [text, speed])
  return out
}

export default function ReviewReply({ review, businessName, category, openUrl, autoStart = true, delay = 0, presetReply, compact }) {
  const [reply, setReply] = useState(presetReply || '')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const started = useRef(false)
  const toast = useToast()
  const typed = useTypewriter(presetReply ? '' : reply)
  const shown = presetReply ? presetReply : typed
  const done = presetReply || (reply && typed.length >= reply.length)

  const run = async () => {
    setLoading(true)
    setReply('')
    const r = await generateReply({ businessName, category, review })
    setReply(r.text)
    setLoading(false)
  }

  useEffect(() => {
    if (!autoStart || presetReply || started.current) return
    started.current = true
    const t = setTimeout(run, delay)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart])

  const copy = async (andOpen) => {
    const ok = await copyText(reply || presetReply)
    if (ok) {
      setCopied(true)
      toast(andOpen ? 'התגובה הועתקה — הדבק אותה בגוגל' : 'התגובה הועתקה')
      setTimeout(() => setCopied(false), 1800)
      store.trackEvent('reply_copy', { biz: businessName?.slice(0, 60) })
    }
    if (andOpen && openUrl) window.open(openUrl, '_blank', 'noopener')
  }

  const negative = review.rating <= 3

  return (
    <div className={cx('inset rounded-xl', compact ? 'p-4' : 'p-5')}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={cx('grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-semibold', negative ? 'bg-bad/12 text-bad-soft' : 'bg-white/[0.06] text-text')}>
            {(review.author || '?').trim().charAt(0)}
          </div>
          <div>
            <div className="text-[14px] font-medium text-white">{review.author || 'לקוח'}</div>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-faint"><Stars value={review.rating} size={12} /> {review.time}</div>
          </div>
        </div>
        <Badge tone={negative ? 'bad' : 'mint'}>{negative ? 'ביקורתית' : 'חיובית'}</Badge>
      </div>
      <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{review.text}</p>

      <div className="mt-4 rounded-lg border border-brand/20 bg-brand/[0.06] p-4">
        <div className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-brand-soft">
          <Icon.spark size={14} /> תגובת Repli
          {loading && <span className="ms-1 text-faint">מנסח…</span>}
        </div>
        {loading || (!shown && autoStart) ? (
          <div className="space-y-2" aria-label="מייצר תגובה">
            <div className="skeleton h-3.5 w-11/12 rounded" />
            <div className="skeleton h-3.5 w-9/12 rounded" />
            <div className="skeleton h-3.5 w-6/12 rounded" />
          </div>
        ) : shown ? (
          <p className="min-h-[3.5em] text-[14.5px] leading-relaxed text-text">{shown}{!done && <span className="ms-0.5 inline-block h-4 w-[1.5px] translate-y-0.5 bg-brand-soft animate-pulse-dot" />}</p>
        ) : (
          <Button size="sm" variant="ghost" onClick={run}><Icon.spark size={15} /> צור תגובה</Button>
        )}
      </div>

      {done && (
        <div className="mt-3 flex flex-wrap gap-2 animate-fade-up">
          <Button size="sm" variant={copied ? 'mint' : 'primary'} onClick={() => copy(false)}>
            {copied ? <Icon.check size={16} /> : <Icon.copy size={16} />} {copied ? 'הועתק' : 'העתק תגובה'}
          </Button>
          {openUrl && (
            <Button size="sm" variant="ghost" onClick={() => copy(true)}>
              העתק ופתח בגוגל <Icon.external size={15} />
            </Button>
          )}
          {!presetReply && (
            <Button size="sm" variant="subtle" onClick={run}>נסח מחדש</Button>
          )}
        </div>
      )}
    </div>
  )
}
