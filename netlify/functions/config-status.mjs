// מחזיר רק אם מפתח מוגדר (true/false) — אף פעם לא את הערך עצמו.
export default async () =>
  new Response(
    JSON.stringify({
      googlePlaces: Boolean(process.env.GOOGLE_PLACES_API_KEY),
      anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
      openai: Boolean(process.env.OPENAI_API_KEY),
      ntfy: Boolean(process.env.NTFY_TOPIC),
    }),
    { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } },
  )
