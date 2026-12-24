/* Shared by every address under /api: who may call, and how often.
   Files whose name starts with "_" are not published as addresses of their own. */

const OWN_HOSTS = new Set(['pitchside-multibrands1.vercel.app', 'pitchside-iota-teal.vercel.app', 'pitchside-git-main-multibrands1.vercel.app'])

/**
 * Only Pitchside's own pages and apps may use these addresses. A browser on another website sends its
 * Origin; anything that isn't this site, the phone apps (capacitor://localhost, https://localhost) or local
 * development is refused. Requests with no Origin (same-site page loads, server checks) pass, and the visitor
 * limit below covers them. This protects the daily allowance; it is not a login.
 */
export function originAllowed(req) {
  const origin = req.headers?.origin
  if (!origin) return true
  try {
    const host = new URL(origin).host
    if (!host) return false
    if (host === req.headers?.host) return true
    if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return true
    if (OWN_HOSTS.has(host)) return true
    const extra = (process.env.PITCHSIDE_ORIGINS || '').split(',').map((h) => h.trim()).filter(Boolean)
    return extra.includes(host)
  } catch {
    return false
  }
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const MAX_VISITORS = 5000
const visitors = new Map()

function visitorOf(req) {
  const h = req.headers ?? {}
  // Vercel sets x-real-ip itself, so a visitor cannot invent one.
  return String(h['x-real-ip'] || h['x-forwarded-for'] || 'unknown').split(',')[0].trim()
}

/**
 * True when one visitor asks for far more than a fan ever would. Replies that come from the shared copy at the
 * edge never get here, so only new questions count. The tally lives in the memory of one running copy of this
 * function: it stops a runaway script, it is not a wall. Many phones can share one address (a bar's wifi, a
 * mobile carrier), so the limits are generous. An address that has not been back for a day is forgotten, as the
 * privacy policy says.
 */
export function overLimit(req, name, limits, now = Date.now()) {
  const key = `${name}|${visitorOf(req)}`
  const row = visitors.get(key) ?? { minute: now, inMinute: 0, hour: now, inHour: 0, day: now, inDay: 0 }
  if (now - row.minute >= MINUTE) Object.assign(row, { minute: now, inMinute: 0 })
  if (now - row.hour >= HOUR) Object.assign(row, { hour: now, inHour: 0 })
  if (now - row.day >= DAY) Object.assign(row, { day: now, inDay: 0 })
  row.inMinute += 1
  row.inHour += 1
  row.inDay += 1
  row.seen = now
  // Most recent visitor last, so the oldest are the ones dropped: after a day, or when the list is full.
  visitors.delete(key)
  visitors.set(key, row)
  for (const [oldest, { seen }] of visitors) {
    if (now - seen < DAY && visitors.size <= MAX_VISITORS) break
    visitors.delete(oldest)
  }
  return row.inMinute > limits.perMinute || row.inHour > limits.perHour || row.inDay > limits.perDay
}

/** For tests: how many addresses are remembered. */
export const remembered = () => visitors.size

/** For tests: forget everyone. */
export function forgetVisitors() {
  visitors.clear()
}

/**
 * The checks every address makes before it does any work. Returns true when the request may go on;
 * otherwise the reply has already been sent. Only an address that takes something in names more than GET.
 */
export function admit(req, res, name, limits, methods = ['GET']) {
  res.setHeader('access-control-allow-origin', '*')
  res.setHeader('access-control-allow-methods', [...methods, 'OPTIONS'].join(', '))
  res.setHeader('access-control-allow-headers', 'content-type')
  const refuse = (status, error) => {
    res.setHeader('cache-control', 'no-store')
    res.status(status).json({ error })
    return false
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return false
  }
  // HEAD is GET without the page itself: some calendar apps and link previews knock that way first. Node leaves the body out by itself.
  if (!methods.includes(req.method === 'HEAD' ? 'GET' : req.method)) return refuse(405, `${methods.join(' or ')} only`)
  if (!originAllowed(req)) return refuse(403, 'Not allowed from this site')
  if (limits && overLimit(req, name, limits)) {
    res.setHeader('retry-after', '60')
    return refuse(429, 'Too many requests. Please wait a minute.')
  }
  return true
}
