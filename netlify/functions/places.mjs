// Google Places API (New) — חיפוש עסק + 3 מתחרים באזור.
// המפתח נשאר בצד השרת בלבד (GOOGLE_PLACES_API_KEY).
const API = 'https://places.googleapis.com/v1'
const hits = new Map()

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } })

function limited(ip, max = 20, windowMs = 60_000) {
  const now = Date.now()
  const arr = (hits.get(ip) || []).filter((t) => now - t < windowMs)
  arr.push(now)
  hits.set(ip, arr)
  return arr.length > max
}

const PLACE_FIELDS = ['id', 'displayName', 'rating', 'userRatingCount', 'formattedAddress', 'shortFormattedAddress', 'primaryType', 'primaryTypeDisplayName', 'location', 'googleMapsUri', 'reviews', 'addressComponents']

async function gfetch(url, key, fields, body) {
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': fields },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error(`places ${res.status}: ${(await res.text()).slice(0, 300)}`)
  return res.json()
}

const km = (a, b) => {
  if (!a || !b) return null
  const R = 6371, toR = (d) => (d * Math.PI) / 180
  const dLat = toR(b.latitude - a.latitude), dLng = toR(b.longitude - a.longitude)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.latitude)) * Math.cos(toR(b.latitude)) * Math.sin(dLng / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10
}

function mapReviews(list = []) {
  const all = list
    .map((r) => ({
      author: r.authorAttribution?.displayName || 'לקוח',
      authorUrl: r.authorAttribution?.uri || null,
      rating: r.rating || 0,
      text: (r.text?.text || r.originalText?.text || '').slice(0, 1200),
      time: r.relativePublishTimeDescription || '',
      publishTime: r.publishTime || null,
    }))
    .filter((r) => r.text)
    .sort((a, b) => (b.publishTime || '').localeCompare(a.publishTime || ''))
  const pos = all.find((r) => r.rating >= 4)
  const neg = all.find((r) => r.rating <= 3)
  const picked = [pos, neg].filter(Boolean)
  return [...picked, ...all.filter((r) => !picked.includes(r))].slice(0, 5)
}

async function competitorsFor(place, key) {
  const typeLabel = place.primaryTypeDisplayName?.text
  if (!typeLabel || !place.location) return []
  const body = {
    textQuery: typeLabel,
    languageCode: 'he',
    regionCode: 'IL',
    maxResultCount: 10,
    locationBias: { circle: { center: place.location, radius: 3000 } },
  }
  if (place.primaryType) body.includedType = place.primaryType
  let data
  try {
    data = await gfetch(`${API}/places:searchText`, key, 'places.id,places.displayName,places.rating,places.userRatingCount,places.location', body)
  } catch {
    delete body.includedType
    data = await gfetch(`${API}/places:searchText`, key, 'places.id,places.displayName,places.rating,places.userRatingCount,places.location', body)
  }
  // דירוג "בייסיאני" — מעדיף מתחרים חזקים באמת ולא עסק עם 3 ביקורות של 5 כוכבים
  const C = 4.3, m = 25
  return (data.places || [])
    .filter((p) => p.id !== place.id && p.rating && p.userRatingCount >= 5)
    .map((p) => ({
      name: p.displayName?.text || '',
      placeId: p.id,
      rating: p.rating,
      reviewCount: p.userRatingCount,
      distanceKm: km(place.location, p.location),
      _w: (p.userRatingCount * p.rating + m * C) / (p.userRatingCount + m),
    }))
    .sort((a, b) => b._w - a._w)
    .slice(0, 3)
    .map(({ _w, ...rest }) => rest)
}

function shape(place, competitors, query) {
  const city = place.addressComponents?.find((c) => c.types?.includes('locality'))?.longText || ''
  return {
    mode: 'live',
    query: query || place.displayName?.text,
    business: {
      name: place.displayName?.text || query,
      placeId: place.id,
      rating: place.rating || 0,
      reviewCount: place.userRatingCount || 0,
      address: place.shortFormattedAddress || place.formattedAddress || '',
      city,
      category: place.primaryTypeDisplayName?.text || '',
      mapsUrl: place.googleMapsUri || `https://www.google.com/maps/place/?q=place_id:${place.id}`,
      reviewUrl: `https://search.google.com/local/writereview?placeid=${place.id}`,
    },
    competitors,
    reviews: mapReviews(place.reviews),
    pendingReplies: null, // Places API לא חושף תגובות בעלים — זמין רק דרך Google Business Profile API
    attribution: 'Google',
  }
}

export default async (req, context) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405)
  const key = process.env.GOOGLE_PLACES_API_KEY
  if (!key) return json({ mode: 'demo_unavailable' })
  if (limited(context?.ip || 'x')) return json({ error: 'rate_limited' }, 429)

  let body
  try { body = await req.json() } catch { return json({ error: 'bad_json' }, 400) }
  const query = String(body.query || '').trim().slice(0, 120)
  const placeId = String(body.placeId || '').trim().slice(0, 200)
  if (!query && !placeId) return json({ error: 'missing' }, 400)

  try {
    let place
    if (placeId) {
      if (!/^[A-Za-z0-9_-]+$/.test(placeId)) return json({ error: 'bad_id' }, 400)
      place = await gfetch(`${API}/places/${placeId}?languageCode=he&regionCode=IL`, key, PLACE_FIELDS.join(','))
    } else {
      const data = await gfetch(`${API}/places:searchText`, key, PLACE_FIELDS.map((f) => `places.${f}`).join(','), {
        textQuery: query, languageCode: 'he', regionCode: 'IL', maxResultCount: 1,
      })
      place = data.places?.[0]
      if (!place) return json({ mode: 'not_found', query })
    }
    const competitors = await competitorsFor(place, key).catch(() => [])
    return json(shape(place, competitors, query))
  } catch (e) {
    console.error(e)
    return json({ mode: 'demo_unavailable', error: 'upstream' })
  }
}
