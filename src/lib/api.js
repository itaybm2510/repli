import { simulateScan, templateReply } from './demo.js'
import { computeScore, buildInsights } from './score.js'

async function post(path, body, timeoutMs = 12000) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`/api/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    })
    if (!res.ok) throw new Error(`${path} ${res.status}`)
    const ct = res.headers.get('content-type') || ''
    if (!ct.includes('application/json')) throw new Error('not json')
    return await res.json()
  } finally {
    clearTimeout(t)
  }
}

function enrich(raw) {
  const { score, breakdown } = computeScore(raw)
  return { ...raw, score, breakdown, insights: buildInsights(raw), ts: Date.now() }
}

/** סריקת מוניטין: Google Places דרך הפונקציה בשרת, ואם אין מפתח/שגיאה — סימולציה מסומנת */
export async function runScan(query) {
  try {
    const data = await post('places', { query })
    if (data && data.mode === 'live' && data.business) return enrich(data)
    if (data && data.mode === 'not_found') return { mode: 'not_found', query }
  } catch {
    /* נופלים למצב הדגמה */
  }
  return enrich(simulateScan(query))
}

/** רענון נתוני עסק קיים לפי placeId (אדמין / דוח) */
export async function refreshPlace(placeId) {
  const data = await post('places', { placeId })
  if (data?.mode !== 'live') throw new Error('refresh failed')
  return enrich(data)
}

export async function generateReply({ businessName, category, review, tone }) {
  try {
    const data = await post('reply', { businessName, category, review, tone }, 20000)
    if (data?.reply) return { text: data.reply, source: data.source || 'ai' }
  } catch {
    /* גיבוי */
  }
  await new Promise((r) => setTimeout(r, 500))
  return { text: templateReply({ businessName, review, tone }), source: 'template' }
}

export function notify(title, message, tags = 'bell') {
  post('notify', { title, message, tags }, 6000).catch(() => {})
}

export async function getConfigStatus() {
  try {
    const res = await fetch('/api/config-status')
    if (!res.ok) throw new Error()
    return await res.json()
  } catch {
    return null
  }
}
