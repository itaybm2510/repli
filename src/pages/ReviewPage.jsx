import { useEffect, useState } from 'react'
import ReviewFlow from '../components/ReviewFlow.jsx'
import { Spinner } from '../components/ui.jsx'
import { store } from '../lib/store.js'
import { notify } from '../lib/api.js'

export default function ReviewPage({ slug }) {
  const [biz, setBiz] = useState(undefined)

  useEffect(() => {
    store.getBusiness(slug).then(setBiz).catch(() => setBiz(null))
    store.trackEvent('qr_open', { slug })
  }, [slug])

  if (biz === undefined) return <div className="grid min-h-dvh place-items-center"><Spinner className="size-6 text-brand" /></div>
  if (!biz) return <div className="grid min-h-dvh place-items-center px-6 text-center text-muted">העמוד לא נמצא.</div>

  return (
    <div className="relative min-h-dvh overflow-hidden bg-ink">
      <div className="pointer-events-none absolute left-1/2 top-[-160px] h-[300px] w-[520px] -translate-x-1/2 rounded-full bg-brand/12 blur-[100px]" aria-hidden />
      <main className="relative mx-auto flex min-h-dvh max-w-sm flex-col px-6 pb-6 pt-14">
        <ReviewFlow
          businessName={biz.name}
          googleUrl={biz.reviewUrl || biz.mapsUrl}
          onGoogle={(rating) => store.trackEvent('qr_google', { slug, rating })}
          onSubmit={async (data) => {
            await store.saveFeedback(slug, data)
            store.trackEvent('qr_feedback', { slug, rating: data.rating })
            notify(`✉️ משוב פרטי ל${biz.name} (${data.rating}★)`, data.text.slice(0, 200), 'envelope')
          }}
        />
      </main>
    </div>
  )
}
