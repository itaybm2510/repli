import { useState } from 'react'
import { CancelModal } from './Modals.jsx'
import { Logo } from './ui.jsx'
import { LEGAL } from '../config.js'

export default function Footer() {
  const [cancel, setCancel] = useState(false)
  return (
    <footer className="hairline-t px-5 py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Logo size={24} />
          <p className="mt-3 text-[13.5px] leading-relaxed text-muted">כל ביקורת נענית. כל כוכב נספר.<br />מוצר של {LEGAL.parent}.</p>
          <p className="mt-3 text-[12px] leading-relaxed text-faint">
            {LEGAL.operator} · ע.מ. {LEGAL.id}<br />{LEGAL.address} · <a href={`mailto:${LEGAL.email}`} className="hover:text-muted">{LEGAL.email}</a> · <a href={`tel:${LEGAL.phone}`} className="hover:text-muted" dir="ltr">{LEGAL.phone}</a>
          </p>
        </div>
        <nav className="grid grid-cols-2 gap-x-10 gap-y-2.5 text-[14px]" aria-label="קישורים משפטיים">
          <a href="#terms" className="text-muted hover:text-white">תקנון ותנאי שימוש</a>
          <a href="#privacy" className="text-muted hover:text-white">מדיניות פרטיות</a>
          <a href="#accessibility" className="text-muted hover:text-white">הצהרת נגישות</a>
          <a href={`mailto:${LEGAL.email}`} className="text-muted hover:text-white">צור קשר</a>
          <button onClick={() => setCancel(true)} className="col-span-2 mt-2 w-fit rounded-lg border border-bad/40 px-3 py-1.5 text-start text-[13px] font-semibold text-[#FB7185] hover:bg-bad/10">ביטול מנוי</button>
        </nav>
      </div>
      <div className="mx-auto mt-10 max-w-6xl text-[12px] text-faint">© {new Date().getFullYear()} Repli. Google ו-Google Maps הם סימנים מסחריים של Google LLC. Repli אינה קשורה ל-Google.</div>
      <CancelModal open={cancel} onClose={() => setCancel(false)} />
    </footer>
  )
}
