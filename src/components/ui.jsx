import { createPortal } from 'react-dom'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { cx } from '../lib/utils.js'

/* ───────── Icons — Lucide geometry, 1.5 stroke, currentColor ───────── */
const mk = (children, name) => {
  const C = ({ size = 18, className = '', ...p }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cx('shrink-0', className)} {...p}>{children}</svg>
  )
  C.displayName = name
  return C
}
export const Icon = {
  check: mk(<path d="M20 6 9 17l-5-5" />, 'check'),
  copy: mk(<><rect x="8" y="8" width="14" height="14" rx="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></>, 'copy'),
  search: mk(<><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>, 'search'),
  spark: mk(<><path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96l-6.14 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z" /><path d="M20 3v4M22 5h-4" /></>, 'spark'),
  shield: mk(<><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></>, 'shield'),
  trend: mk(<><path d="M22 7 13.5 15.5 8.5 10.5 2 17" /><path d="M16 7h6v6" /></>, 'trend'),
  chat: mk(<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />, 'chat'),
  bell: mk(<><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>, 'bell'),
  qr: mk(<><rect x="3" y="3" width="5" height="5" rx="1" /><rect x="16" y="3" width="5" height="5" rx="1" /><rect x="3" y="16" width="5" height="5" rx="1" /><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1" /></>, 'qr'),
  external: mk(<><path d="M15 3h6v6M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>, 'external'),
  arrow: mk(<><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></>, 'arrow'),
  plus: mk(<path d="M5 12h14M12 5v14" />, 'plus'),
  x: mk(<path d="M18 6 6 18M6 6l12 12" />, 'x'),
  lock: mk(<><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>, 'lock'),
  card: mk(<><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></>, 'card'),
  clock: mk(<><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>, 'clock'),
  pin: mk(<><path d="M20 10c0 5-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 15 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" /></>, 'pin'),
  refresh: mk(<><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></>, 'refresh'),
  alert: mk(<><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></>, 'alert'),
}

/* ───────── Brand ───────── */
export function Logo({ className = '', size = 28, word = true }) {
  return (
    <a href="/" className={cx('inline-flex items-center gap-2.5 select-none', className)} aria-label="Repli — דף הבית" dir="ltr">
      <img src="/logo-mark.png" alt="" style={{ height: size, width: 'auto' }} />
      {word && <img src="/logo-word.png" alt="Repli" style={{ height: size * 0.72, width: 'auto' }} />}
    </a>
  )
}

/* ───────── Buttons: flat fill + inner top highlight + neutral shadow ───────── */
const BTN = {
  primary: 'bg-brand text-white hover:bg-brand-2 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.16),0_1px_2px_rgba(0,0,0,0.4)]',
  mint: 'bg-mint text-ink hover:bg-mint-2 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.25),0_1px_2px_rgba(0,0,0,0.4)]',
  ghost: 'bg-white/[0.04] text-text hover:bg-white/[0.07] border border-white/[0.09] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]',
  subtle: 'text-muted hover:text-white hover:bg-white/[0.05]',
  danger: 'bg-bad/10 text-bad-soft hover:bg-bad/15 border border-bad/30',
}
const SIZE = {
  sm: 'h-10 px-3.5 text-[13.5px] rounded-lg gap-1.5',
  md: 'h-11 px-5 text-[15px] rounded-[10px] gap-2',
  lg: 'h-12 px-6 text-[15.5px] rounded-xl gap-2',
}

export function Button({ variant = 'primary', size = 'md', className = '', loading, children, ...props }) {
  const Tag = props.href ? 'a' : 'button'
  return (
    <Tag {...props} disabled={loading || props.disabled}
      className={cx('press inline-flex items-center justify-center font-medium whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none', BTN[variant], SIZE[size], className)}>
      {loading ? <Spinner /> : children}
    </Tag>
  )
}

export function Spinner({ className = '' }) {
  return <span className={cx('inline-block size-4 rounded-full border-[1.5px] border-current border-t-transparent animate-spin', className)} aria-label="טוען" />
}

export function Card({ className = '', children, ...p }) {
  return <div {...p} className={cx('surface rounded-2xl', className)}>{children}</div>
}

const TONES = {
  brand: 'bg-brand/12 text-brand-soft border-brand/25',
  mint: 'bg-mint/10 text-mint-2 border-mint/25',
  warn: 'bg-warn/10 text-warn border-warn/25',
  bad: 'bg-bad/10 text-bad-soft border-bad/25',
  muted: 'bg-white/[0.03] text-muted border-white/[0.09]',
}
export function Badge({ tone = 'muted', className = '', children }) {
  return <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12px] font-medium leading-5', TONES[tone], className)}>{children}</span>
}

export function Eyebrow({ children, dot = 'mint', icon: Ico, className = '' }) {
  return (
    <span className={cx('inline-flex items-center gap-2 rounded-full border border-white/[0.09] bg-white/[0.025] px-3 py-1 text-[13px] font-medium text-muted', className)}>
      {Ico ? <Ico size={14} className="text-mint" /> : <span className={cx('size-1.5 rounded-full', dot === 'mint' ? 'bg-mint' : 'bg-brand')} />}
      {children}
    </span>
  )
}

export function Stars({ value = 0, size = 14, className = '' }) {
  return (
    <span className={cx('inline-flex items-center gap-[2px]', className)} dir="ltr" aria-label={`${value} מתוך 5 כוכבים`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)))
        const id = `s${i}-${Math.round(fill * 100)}`
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 20 20" aria-hidden>
            <defs>
              <linearGradient id={id}><stop offset={`${fill * 100}%`} stopColor="#FBBF24" /><stop offset={`${fill * 100}%`} stopColor="rgba(255,255,255,0.14)" /></linearGradient>
            </defs>
            <path fill={`url(#${id})`} d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" />
          </svg>
        )
      })}
    </span>
  )
}

export function SectionTitle({ eyebrow, title, sub, className = '', align = 'center' }) {
  return (
    <div className={cx('max-w-2xl', align === 'center' ? 'mx-auto text-center' : 'text-start', className)}>
      {eyebrow && <div className="mb-5"><Eyebrow>{eyebrow}</Eyebrow></div>}
      <h2 className="t-h2">{title}</h2>
      {sub && <p className="t-lead mt-4">{sub}</p>}
    </div>
  )
}

export function Modal({ open, onClose, title, children, wide }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    setTimeout(() => ref.current?.querySelector('input,button,textarea')?.focus(), 60)
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px] animate-[fade-up_200ms_var(--ease-studio)_both]" onClick={onClose} />
      <div ref={ref} className={cx('surface relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl p-6 animate-fade-up sm:rounded-3xl sm:p-8', wide ? 'sm:max-w-2xl' : 'sm:max-w-md')}>
        <div className="mb-6 flex items-start justify-between gap-4">
          <h3 className="text-[20px] font-semibold tracking-[-0.01em] text-white">{title}</h3>
          <button onClick={onClose} className="press -m-2 grid size-10 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white" aria-label="סגירה"><Icon.x /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}

export function Checkbox({ checked, onChange, children, required }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-[13.5px] leading-relaxed text-muted">
      <span className="relative mt-0.5 grid size-[18px] shrink-0 place-items-center">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} required={required}
          className="peer absolute inset-0 cursor-pointer appearance-none rounded-[5px] border border-white/20 bg-ink-2 transition-colors duration-150 checked:border-brand checked:bg-brand" />
        <Icon.check size={13} strokeWidth="2.25" className="pointer-events-none relative text-white opacity-0 transition-opacity duration-150 peer-checked:opacity-100" />
      </span>
      <span>{children}</span>
    </label>
  )
}

/* ───────── Toasts ───────── */
const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const show = useCallback((text, tone = 'mint') => {
    const id = Math.random()
    setItems((s) => [...s, { id, text, tone }])
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 2400)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className="surface flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-medium text-white animate-fade-up">
            {t.tone === 'bad' ? <Icon.alert size={16} className="text-bad-soft" /> : <Icon.check size={16} className="text-mint" />}
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}
