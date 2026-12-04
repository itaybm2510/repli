import { useEffect, useState } from 'react'
import Scanner from '../components/Scanner.jsx'
import Features from '../components/Features.jsx'
import Pricing from '../components/Pricing.jsx'
import Footer from '../components/Footer.jsx'
import { SignupModal } from '../components/Modals.jsx'
import { Button, Eyebrow, Icon, Logo, SectionTitle } from '../components/ui.jsx'
import HeroPreview from '../components/HeroPreview.jsx'
import { LEGAL } from '../config.js'
import { store } from '../lib/store.js'
import { cx, sessionOnce } from '../lib/utils.js'

function Header({ onTrial }) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <header className={cx('fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-200', scrolled ? 'border-b border-white/[0.07] bg-ink/80 backdrop-blur-xl' : 'border-b border-transparent')}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Logo size={26} />
        <nav className="hidden items-center gap-1 text-[14px] md:flex" aria-label="ניווט ראשי">
          <a href="#scan" className="press rounded-lg px-3 py-2 text-muted hover:text-white">סורק חינם</a>
          <a href="#features" className="press rounded-lg px-3 py-2 text-muted hover:text-white">יכולות</a>
          <a href="#pricing" className="press rounded-lg px-3 py-2 text-muted hover:text-white">מחירים</a>
          <a href="#faq" className="press rounded-lg px-3 py-2 text-muted hover:text-white">שאלות</a>
        </nav>
        <Button size="sm" variant="primary" onClick={onTrial}>14 יום ב-49 ₪</Button>
      </div>
    </header>
  )
}

const FAQ = [
  ['האם Repli כותבת ביקורות או קונה אותן?', 'לא, ולעולם לא. Repli עוזרת לענות לביקורות אמיתיות של הלקוחות שלך ולהזמין לקוחות אמיתיים לכתוב ביקורת. ביקורות מזויפות מפרות את המדיניות של גוגל ואת החוק, ואנחנו לא נוגעים בזה.'],
  ['צריך לתת לכם את הסיסמה לגוגל?', 'אף פעם. לא נבקש סיסמה. החיבור לפרופיל נעשה דרך הרשאת ניהול רשמית של Google Business Profile, ואפשר לבטל אותה בכל רגע מתוך החשבון שלך.'],
  ['התגובות מתפרסמות לבד?', 'לא. כל תגובה מגיעה אליך מוכנה. עוברים עליה, משנים אם רוצים, ומפרסמים בלחיצה. אתה תמיד שולט במה שנכתב בשם העסק.'],
  ['איך עובד ה-QR החכם?', 'הלקוח סורק, מדרג בשנייה, ומגיע ישר לטופס הביקורת בגוגל. מי שרוצה יכול גם לשלוח הודעה פרטית לבעל העסק. כל לקוח מקבל אפשרות שווה לפרסם בגוגל, ככה שהשיטה עומדת במדיניות של גוגל.'],
  ['איך מבטלים?', 'בכפתור "ביטול מנוי" בתחתית כל עמוד. בלי שיחת שימור ובלי טפסים מסובכים. הביטול נכנס לתוקף תוך 3 ימי עסקים לכל היותר, ומאותו רגע אין חיובים נוספים.'],
]

export default function Landing() {
  const [plan, setPlan] = useState(null)

  useEffect(() => {
    if (sessionOnce('repli:visit')) store.trackEvent('visit', { ref: document.referrer ? new URL(document.referrer).hostname : '' })
  }, [])

  const choose = (p) => {
    if (!p) { document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' }); return }
    store.trackEvent('pricing_click', { plan: p })
    setPlan(p)
  }

  return (
    <div className="relative overflow-x-clip">
      <Header onTrial={() => choose('trial')} />

      <section id="scan" className="relative px-5 pb-20 pt-32 text-center sm:pb-28 sm:pt-44">
        <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden />
        <div className="pointer-events-none absolute left-1/2 top-[-120px] h-[460px] w-[820px] -translate-x-1/2 rounded-full bg-brand/[0.14] blur-[120px]" aria-hidden />

        <div className="relative">
          <div className="animate-fade-up"><Eyebrow>מנוע מוניטין לעסקים מקומיים בישראל</Eyebrow></div>
          <h1 className="t-display mx-auto mt-7 max-w-4xl animate-fade-up [animation-delay:60ms]">
            הפוך את הפרופיל שלך בגוגל למכונת לקוחות אוטומטית
          </h1>
          <p className="t-lead mx-auto mt-6 max-w-2xl animate-fade-up [animation-delay:120ms]">
            ניתוח מתחרים בזמן אמת ותגובות AI בעברית, כדי שלקוחות יסמכו עליך ויבחרו בך.
          </p>

          <div className="mt-12 animate-fade-up [animation-delay:180ms]">
            <div className="mb-4 text-[14.5px] font-medium text-text">הקלד את שם העסק שלך בגוגל וקבל אבחון מוניטין + ניתוח מתחרים, חינם, תוך 10 שניות</div>
            <Scanner onPricing={choose} idle={<HeroPreview />} />
          </div>
        </div>
      </section>

      <section className="px-5">
        <div className="mx-auto grid max-w-6xl grid-cols-1 hairline-t hairline-b sm:grid-cols-3">
          {[
            ['0 ₪', 'לאבחון מלא', 'בלי הרשמה ובלי כרטיס אשראי'],
            ['10 שנ׳', 'עד התוצאה', 'דירוג, מתחרים ותגובות מוכנות'],
            ['1 קליק', 'מביקורת לתגובה', 'מעתיקים, מדביקים בגוגל, וזהו'],
          ].map(([n, l, t], i) => (
            <div key={n} className={cx('px-1 py-7 sm:px-8 sm:py-10', i > 0 && 'hairline-t sm:border-t-0 sm:border-s sm:border-white/[0.08]')}>
              <div className="num shrink-0 text-[34px] font-semibold leading-none tracking-[-0.03em] text-white sm:text-[40px]">{n}</div>
              <div className="mt-3">
                <div className="text-[15px] font-medium text-text">{l}</div>
                <div className="mt-0.5 text-[13.5px] text-muted">{t}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Features />
      <Pricing onChoose={choose} />

      <section id="faq" className="scroll-mt-20 px-5 py-24 sm:py-32">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
          <div className="md:sticky md:top-28 md:self-start">
            <SectionTitle align="start" eyebrow="שאלות נפוצות" title="מה בעלי עסקים שואלים אותנו" />
            <p className="mt-4 text-[14.5px] text-muted">לא מצאתם תשובה? <a href={`mailto:${LEGAL.email}`} className="text-text underline decoration-white/25 underline-offset-4 hover:decoration-white/60">כתבו לנו</a> ונחזור תוך יום עסקים.</p>
          </div>
          <div className="hairline-t">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group hairline-b [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-5 text-[16px] font-medium text-white">
                  {q}
                  <Icon.plus size={18} className="text-muted transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-open:rotate-45" />
                </summary>
                <p className="-mt-1 pb-6 text-[15px] leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden px-5 pb-28 pt-8">
        <div className="pointer-events-none absolute bottom-[-200px] left-1/2 h-[400px] w-[700px] -translate-x-1/2 rounded-full bg-brand/[0.12] blur-[120px]" aria-hidden />
        <div className="relative mx-auto max-w-3xl text-center">
          <h2 className="t-h2">כל ביקורת נענית. כל כוכב נספר.</h2>
          <p className="t-lead mx-auto mt-4 max-w-xl">תוך 10 שניות תראה איפה העסק שלך עומד מול המתחרים. בחינם.</p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Button size="lg" variant="primary" href="#scan"><Icon.search size={18} /> לסריקה חינם</Button>
            <Button size="lg" variant="ghost" onClick={() => choose('trial')}>14 יום ב-49 ₪</Button>
          </div>
        </div>
      </section>

      <Footer />
      <SignupModal plan={plan} onClose={() => setPlan(null)} />
    </div>
  )
}
