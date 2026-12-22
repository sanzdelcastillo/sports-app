/**
 * Which "Open in…" buttons open the service's own iPhone app?
 *
 * Every service publishes the list of its addresses that a phone should hand to its app, and iPhones read those lists
 * from Apple. This asks Apple for the same lists and tries every address in src/data/rights against them. It needs the
 * internet, so it is not part of `npm test`: run it now and then, and after changing an address.
 */
import { BOOKS, COUNTRIES } from '../src/data/rights'

type Part = { '/'?: string; '?'?: string | Record<string, string>; '#'?: string; exclude?: boolean }
type Entry = { appID?: string; appIDs?: string[]; paths?: string[]; components?: Part[] }

const pattern = (p: string) => new RegExp(`^${[...p].map((c) => (c === '*' ? '.*' : c === '?' ? '.' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('')}$`)

/** Apple's rules: the first line that fits decides, and a line can say "not this one". */
function opens(entry: Entry, url: URL): boolean {
  const query = url.search.slice(1)
  if (entry.components) {
    for (const part of entry.components) {
      if (part['/'] !== undefined && !pattern(part['/']).test(url.pathname)) continue
      if (part['#'] !== undefined && !pattern(part['#']).test(url.hash.slice(1))) continue
      if (typeof part['?'] === 'string' && !pattern(part['?']).test(query)) continue
      if (typeof part['?'] === 'object' && !Object.entries(part['?']).every(([key, value]) => pattern(value).test(url.searchParams.get(key) ?? ''))) continue
      return !part.exclude
    }
    return false
  }
  for (const line of entry.paths ?? []) {
    const not = line.startsWith('NOT ')
    if (pattern(not ? line.slice(4) : line).test(url.pathname)) return !not
  }
  return false
}

const lists = new Map<string, Promise<Entry[] | null>>()
function listOf(host: string): Promise<Entry[] | null> {
  let list = lists.get(host)
  if (!list) {
    list = fetch(`https://app-site-association.cdn-apple.com/a/v1/${host}`, { signal: AbortSignal.timeout(15_000) })
      .then(async (r) => (r.ok ? (((await r.json()) as { applinks?: { details?: Entry[] } }).applinks?.details ?? null) : null))
      .catch(() => null)
    lists.set(host, list)
  }
  return list
}

for (const country of COUNTRIES) {
  console.log(`\n${BOOKS[country].name}`)
  for (const p of BOOKS[country].providers) {
    if (p.channelApps) continue
    const url = new URL(p.app ?? p.url)
    const list = await listOf(url.hostname)
    // Links to Apple TV open the TV app without a list: both are Apple's.
    const says =
      url.hostname === 'tv.apple.com' ? 'its app (Apple)' : !list ? 'web page (no list published)' : (Array.isArray(list) ? list : Object.values(list)).some((e) => opens(e, url)) ? 'its app' : 'WEB PAGE: another address may do better'
    console.log(`  ${p.name.padEnd(38)} ${says.padEnd(40)} ${url.href}`)
  }
}
