/* The one thing Pitchside's server remembers between two questions: which phones want goal alerts, and what the games in
   play looked like a moment ago. It is a Redis database that answers over the web (Upstash, from Vercel's own shop), so
   nothing has to be installed. Without its address and key goal alerts are off, and the server remembers nothing. */

const place = () => ({
  url: (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/$/, ''),
  key: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '',
})

export const hasShelf = () => Boolean(place().url && place().key)

/** Several commands in one trip, answered in the same order. Throws when any of them failed. */
export async function redis(commands) {
  if (!commands.length) return []
  const { url, key } = place()
  const r = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify(commands.map((c) => c.map(String))),
    signal: AbortSignal.timeout(8000),
  })
  if (!r.ok) throw new Error(`the shelf answered ${r.status}`)
  return (await r.json()).map((one) => {
    if (one.error) throw new Error(`the shelf said ${one.error}`)
    return one.result
  })
}
