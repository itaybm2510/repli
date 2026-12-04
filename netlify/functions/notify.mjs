// התראות Push אליכם דרך ntfy.sh. ה-topic נשאר סודי בצד השרת.
const hits = new Map()
const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } })
function limited(ip, max = 12, windowMs = 60_000) {
  const now = Date.now()
  const arr = (hits.get(ip) || []).filter((t) => now - t < windowMs)
  arr.push(now); hits.set(ip, arr)
  return arr.length > max
}

export default async (req, context) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405)
  const topic = process.env.NTFY_TOPIC
  if (!topic) return json({ ok: false, reason: 'not_configured' })
  if (limited(context?.ip || 'x')) return json({ error: 'rate_limited' }, 429)
  let b
  try { b = await req.json() } catch { return json({ error: 'bad_json' }, 400) }
  const server = (process.env.NTFY_SERVER || 'https://ntfy.sh').replace(/\/$/, '')
  try {
    const res = await fetch(server, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic,
        title: String(b.title || 'Repli').slice(0, 120),
        message: String(b.message || '').slice(0, 600) || '—',
        tags: String(b.tags || 'bell').split(',').map((t) => t.trim()).filter(Boolean).slice(0, 3),
        priority: 4,
        click: process.env.URL ? `${process.env.URL}/#admin` : undefined,
      }),
    })
    return json({ ok: res.ok })
  } catch {
    return json({ ok: false }, 502)
  }
}
