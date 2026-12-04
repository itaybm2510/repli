import { Badge, Button, Card, Icon, SectionTitle } from './ui.jsx'
import { PLANS, TRIAL } from '../config.js'
import { cx } from '../lib/utils.js'

export default function Pricing({ onChoose }) {
  return (
    <section id="pricing" className="scroll-mt-20 px-5 py-24 sm:py-32">
      <SectionTitle eyebrow="תמחור" title="מחיר ברור, בלי התחייבות" sub='כל המחירים כוללים מע"מ. מנוי חודשי שמבטלים בקליק.' />

      <div className="mx-auto mt-16 grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <Card key={p.id} className={cx('relative flex flex-col p-7', p.popular && 'border-brand/45 bg-card-2')}>
            <div className="flex items-center justify-between">
              <div className="text-[15px] font-medium text-white" dir="ltr">{p.name}</div>
              {p.popular && <Badge tone="brand">הכי פופולרי</Badge>}
            </div>
            <div className="mt-6 flex items-baseline gap-1.5">
              <span className="num text-[48px] font-semibold leading-none tracking-[-0.03em] text-white">{p.price}</span>
              <span className="text-[14px] text-muted">₪ לחודש</span>
            </div>
            <p className="mt-3 min-h-[2.8em] text-[14px] leading-relaxed text-muted">{p.tagline}</p>
            <ul className="mt-6 space-y-3 hairline-t pt-6">
              {p.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-[14.5px] text-text"><Icon.check size={16} className="mt-[3px] text-mint" /> {f}</li>
              ))}
            </ul>
            <div className="mt-auto pt-8">
              <Button variant={p.popular ? 'primary' : 'ghost'} size="lg" className="w-full" onClick={() => onChoose(p.id)}>בחירת {p.name}</Button>
            </div>
          </Card>
        ))}
      </div>

      <div className="mx-auto mt-4 max-w-6xl">
        <div className="surface-flat flex flex-col gap-5 rounded-2xl p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-mint/25 bg-mint/10 text-mint"><Icon.clock size={18} /></div>
            <div>
              <div className="text-[16px] font-semibold text-white">רוצים לנסות קודם? 14 יום של Pro מלא ב-<span className="num">{TRIAL.price}</span> ₪</div>
              <div className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-muted">בסוף התקופה המנוי ממשיך במסלול Pro ב-249 ₪ לחודש. נשלח לך תזכורת 3 ימים לפני החיוב, ואפשר לבטל בקליק עד אז.</div>
            </div>
          </div>
          <Button variant="mint" size="lg" className="w-full shrink-0 sm:w-auto" onClick={() => onChoose('trial')}>מתחילים ב-49 ₪</Button>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-3xl flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[13.5px] text-muted">
        <span className="inline-flex items-center gap-2"><Icon.lock size={16} className="text-faint" /> סליקה ישראלית מאובטחת</span>
        <span className="inline-flex items-center gap-2"><Icon.card size={16} className="text-faint" /> חשבונית בכל חודש</span>
        <span className="inline-flex items-center gap-2"><Icon.x size={16} className="text-faint" /> ביטול בקליק, בלי שיחת שימור</span>
      </div>
    </section>
  )
}
