import { cityOf } from './zones'

/** The phone's own zone, asked each time because phones travel. U.S. Eastern where a phone will not say. */
export function phoneZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York'
  } catch {
    return 'America/New_York'
  }
}

/** Every time and day in the app follows this one clock: the phone's, or the place the fan picked in Settings. */
let zone = phoneZone()

export function currentZone(): string {
  return zone
}

/** Kept with the fan's other settings (stores/AppState), which sets it here before anything is drawn. */
export function setZone(picked: string | null): void {
  zone = picked ?? phoneZone()
}

/** Whose clock the times follow, for a sentence: "EST", or "Madrid time" where a zone has no short name people know. */
export function zoneName(now = new Date(), timeZone = zone): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' }).formatToParts(now)
  const short = parts.find((p) => p.type === 'timeZoneName')?.value
  return !short || /^(GMT|UTC)[+-]/.test(short) ? `${cityOf(timeZone)} time` : short
}

const DAY_MS = 24 * 60 * 60 * 1000

export function parseUtc(iso: string): Date {
  return new Date(iso)
}

/** Building a date formatter is slow and a week needs hundreds, so each kind is made once and kept. */
const formatters = new Map<string, Intl.DateTimeFormat>()
function formatter(timeZone: string, kind: string, options: Intl.DateTimeFormatOptions, locale = 'en-US'): Intl.DateTimeFormat {
  const key = `${kind}|${timeZone}`
  let made = formatters.get(key)
  if (!made) {
    made = new Intl.DateTimeFormat(locale, { timeZone, ...options })
    formatters.set(key, made)
  }
  return made
}

export function formatKickoff(
  iso: string,
  timeZone = zone,
): { time: string; clock: string; time24: string; day: string; dateKey: string; weekday: string } {
  const date = parseUtc(iso)
  const weekday = formatter(timeZone, 'weekday', { weekday: 'short' }).format(date)
  const monthDay = formatter(timeZone, 'monthDay', { month: 'short', day: 'numeric' }).format(date)
  return {
    time: formatter(timeZone, 'time', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(date),
    /** The same without the time zone, for tight spots. */
    clock: formatter(timeZone, 'clock', { hour: 'numeric', minute: '2-digit' }).format(date),
    /** "19:30", for sorting and for the parts of a day. */
    time24: formatter(timeZone, 'time24', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, 'en-GB').format(date),
    day: `${weekday}, ${monthDay}`,
    dateKey: formatter(timeZone, 'dateKey', { year: 'numeric', month: '2-digit', day: '2-digit' }, 'en-CA').format(date),
    weekday,
  }
}

/** "Today", "Tomorrow", "Yesterday" or "Sat, Dec 26", by the fan's own calendar. */
export function dayLabel(iso: string, now = new Date(), timeZone = zone): string {
  const { dateKey, day } = formatKickoff(iso, timeZone)
  const today = Date.parse(`${formatKickoff(now.toISOString(), timeZone).dateKey}T00:00:00Z`)
  const away = Math.round((Date.parse(`${dateKey}T00:00:00Z`) - today) / DAY_MS)
  return away === 0 ? 'Today' : away === 1 ? 'Tomorrow' : away === -1 ? 'Yesterday' : day
}

export function formatVenueDate(iso: string, timeZone = zone): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(parseUtc(iso))
}

/** A calendar day (YYYY-MM-DD) in words: "December 21, 2026". */
export function longDay(day: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`))
}

/** How far back results are kept. */
export const RESULTS_DAYS = 7


/** How far a zone's clock is ahead of UTC at a given moment, in milliseconds. */
function zoneOffset(at: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(at))
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  return Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'), n('second')) - Math.floor(at / 1000) * 1000
}

/** The moment a calendar day (YYYY-MM-DD) begins in a time zone. */
export function startOfDay(day: string, timeZone = zone): Date {
  const utc = Date.parse(`${day}T00:00:00Z`)
  // Twice, because the clocks may change between the two moments.
  const first = utc - zoneOffset(utc, timeZone)
  return new Date(utc - zoneOffset(first, timeZone))
}

/** Today and the seven days after it, by the fan's own calendar, plus the last RESULTS_DAYS days of results. */
export function weekWindow(now = new Date(), timeZone = zone): { start: Date; end: Date } {
  const today = Date.parse(`${formatKickoff(now.toISOString(), timeZone).dateKey}T00:00:00Z`)
  const day = (offset: number) => startOfDay(new Date(today + offset * DAY_MS).toISOString().slice(0, 10), timeZone)
  return { start: day(-RESULTS_DAYS), end: day(8) }
}

export function isInWindow(iso: string, start: Date, end: Date): boolean {
  const t = parseUtc(iso).getTime()
  return t >= start.getTime() && t < end.getTime()
}

export function overlapMs(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): number {
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart))
}

export const MATCH_LENGTH_MS = 2.5 * 60 * 60 * 1000

export function relativeLabel(iso: string, now = new Date()): string {
  const diff = parseUtc(iso).getTime() - now.getTime()
  const abs = Math.abs(diff)
  const mins = Math.round(abs / 60000)
  if (mins < 2) return diff >= 0 ? 'Starting now' : 'Just now'
  if (mins < 60) return diff >= 0 ? `In ${mins} min` : `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 36) return diff >= 0 ? `In ${hours} hr` : `${hours} hr ago`
  const days = Math.round(hours / 24)
  return diff >= 0 ? `In ${days} days` : `${days} days ago`
}
