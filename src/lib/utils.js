export const cx = (...a) => a.filter(Boolean).join(' ')

export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

export function hashString(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// PRNG דטרמיניסטי — אותו שם עסק תמיד מקבל אותה סימולציה
export function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const fmt = (n, d = 0) =>
  Number(n || 0).toLocaleString('he-IL', { minimumFractionDigits: d, maximumFractionDigits: d })

export function relTime(ts) {
  const diff = Date.now() - ts
  const m = Math.round(diff / 60000)
  if (m < 1) return 'עכשיו'
  if (m < 60) return `לפני ${m} דק׳`
  const h = Math.round(m / 60)
  if (h < 24) return `לפני ${h} שע׳`
  const d = Math.round(h / 24)
  if (d < 30) return `לפני ${d} ימים`
  return new Date(ts).toLocaleDateString('he-IL')
}

export const dateStr = (ts) => new Date(ts).toLocaleDateString('he-IL', { day: 'numeric', month: 'short', year: 'numeric' })

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}

export function randomId(len = 10) {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789'
  const arr = crypto.getRandomValues(new Uint8Array(len))
  return Array.from(arr, (b) => chars[b % chars.length]).join('')
}

export function slugify(str) {
  const base = str.toLowerCase().replace(/[^a-z0-9֐-׿]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24)
  return `${base || 'biz'}-${randomId(4)}`
}

export function sessionOnce(key) {
  try {
    if (sessionStorage.getItem(key)) return false
    sessionStorage.setItem(key, '1')
    return true
  } catch {
    return true
  }
}
