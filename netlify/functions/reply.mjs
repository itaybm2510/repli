// ניסוח תגובה לביקורת: Anthropic (עדיפות) → OpenAI (גיבוי). אם אין מפתח — 503 והלקוח משתמש בתבנית.
const hits = new Map()
const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } })
function limited(ip, max = 30, windowMs = 60_000) {
  const now = Date.now()
  const arr = (hits.get(ip) || []).filter((t) => now - t < windowMs)
  arr.push(now); hits.set(ip, arr)
  return arr.length > max
}

const SYSTEM = `אתה כותב תגובות של בעל עסק לביקורות בגוגל, בעברית טבעית של בעל עסק ישראלי מקצועי וחם.
כללים:
- 2–4 משפטים, עד 70 מילים. בלי כותרות, בלי האשטגים, בלי מרכאות סביב התשובה.
- פנה למבקר בשמו הפרטי אם הוא נראה כשם אמיתי. אם המגדר לא ברור, נסח בלשון שמתאימה לכל המגדרים.
- ביקורת חיובית: תודה ספציפית שמתייחסת למשהו שהלקוח ציין, והזמנה לחזור. לכל היותר אימוג׳י אחד.
- ביקורת ביקורתית: הכרה כנה בחוויה והתנצלות על החוויה, בלי התגוננות ובלי ויכוח. הצע להמשיך את השיחה בפרטי (בלי להמציא מספר טלפון). בלי אימוג׳י.
- לעולם אל תמציא עובדות, הנחות, פיצויים, החזרים או הבטחות. אל תודה באחריות משפטית. אל תציין מידע אישי.
- אל תבקש מהלקוח לשנות או למחוק את הביקורת.
- כתוב כאדם, לא כמו בוט. החזר רק את טקסט התגובה.`

const userPrompt = ({ businessName, category, review, tone }) =>
  `שם העסק: ${businessName}\nסוג העסק: ${category || 'עסק מקומי'}\nטון: ${tone || 'חם ומקצועי'}\nשם המבקר: ${review.author || 'לא ידוע'}\nדירוג: ${review.rating} מתוך 5\nטקסט הביקורת:\n"""${review.text}"""`

async function anthropic(payload) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5', max_tokens: 400, system: SYSTEM, messages: [{ role: 'user', content: userPrompt(payload) }] }),
  })
  if (!res.ok) throw new Error(`anthropic ${res.status}: ${(await res.text()).slice(0, 200)}`)
  const data = await res.json()
  return data.content?.map((c) => c.text || '').join('').trim()
}

async function openai(payload) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4.1-mini', max_tokens: 400, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: userPrompt(payload) }] }),
  })
  if (!res.ok) throw new Error(`openai ${res.status}`)
  const data = await res.json()
  return data.choices?.[0]?.message?.content?.trim()
}

export default async (req, context) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405)
  if (limited(context?.ip || 'x')) return json({ error: 'rate_limited' }, 429)
  let b
  try { b = await req.json() } catch { return json({ error: 'bad_json' }, 400) }
  const review = b.review || {}
  const payload = {
    businessName: String(b.businessName || 'העסק').slice(0, 80),
    category: String(b.category || '').slice(0, 60),
    tone: String(b.tone || '').slice(0, 40),
    review: { author: String(review.author || '').slice(0, 60), rating: Math.max(1, Math.min(5, Number(review.rating) || 3)), text: String(review.text || '').slice(0, 1500) },
  }
  if (!payload.review.text) return json({ error: 'missing' }, 400)

  const providers = []
  if (process.env.ANTHROPIC_API_KEY) providers.push(['anthropic', anthropic])
  if (process.env.OPENAI_API_KEY) providers.push(['openai', openai])
  for (const [name, fn] of providers) {
    try {
      const reply = (await fn(payload))?.replace(/^["“”]+|["“”]+$/g, '').trim()
      if (reply) return json({ reply, source: name })
    } catch (e) { console.error(e.message) }
  }
  return json({ error: 'no_provider' }, 503)
}
