import { capital, language, locale, nameFor, t } from './words'
import { cityOf, hasShortName } from './zones'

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

/** "EST" where a zone has letters people know it by. Outside English only the U.S. and Canada: Mexico does not say "CST". */
function letters(at: Date, timeZone: string): string {
  const parts = formatter(timeZone, 'letters', { timeZoneName: 'short' }, 'en-US').formatToParts(at)
  const short = parts.find((p) => p.type === 'timeZoneName')?.value ?? ''
  return /^(GMT|UTC)[+-]/.test(short) || (language() !== 'en' && !hasShortName(timeZone)) ? '' : short
}

/** The same in French Canada, summer and winter: "HE", heure de l'Est. The other zones have no letters a fan would know. */
const FRENCH_LETTERS: Record<string, string> = { E: 'HE', C: 'HC', M: 'HR', P: 'HP', A: 'HA', N: 'HT' }
const lettersShown = (short: string) => (language() === 'fr' ? (FRENCH_LETTERS[/^([ECMPAN])[SD]T$/.exec(short)?.[1] ?? ''] ?? '') : short)

/** Whose clock the times follow, for a sentence: "EST" or "Madrid time", "hora del Este" or "hora de Madrid". */
export function zoneName(now = new Date(), timeZone = zone): string {
  const short = letters(now, timeZone)
  const words = nameFor('zones', short || `time ${timeZone}`)
  return words ?? (short || t('{city} time', { city: cityOf(timeZone) }))
}

const DAY_MS = 24 * 60 * 60 * 1000

export function parseUtc(iso: string): Date {
  return new Date(iso)
}

/** Building a date formatter is slow and a week needs hundreds, so each kind is made once and kept. */
const formatters = new Map<string, Intl.DateTimeFormat>()
function formatter(timeZone: string, kind: string, options: Intl.DateTimeFormatOptions, tongue = locale()): Intl.DateTimeFormat {
  const key = `${kind}|${timeZone}|${tongue}`
  let made = formatters.get(key)
  if (!made) {
    made = new Intl.DateTimeFormat(tongue, { timeZone, ...options })
    formatters.set(key, made)
  }
  return made
}

/**
 * Phones differ in small things: a space that does not break, "a. m.", a full stop after "sáb". One way everywhere.
 * French keeps its full stops ("sam. 26 déc.") and says "1er janvier".
 */
const tidy = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ').replace(/([ap])\. ?m\./, '$1.m.')
const bare = (text: string) => (language() === 'fr' ? tidy(text).replace(/^1 /, '1er ') : tidy(text).replace(/\./g, ''))

/** "19 h 30" and "20 h", on one line. Put together here, because phones write it in several ways. */
const frenchClock = (time24: string) => {
  const [hour, minute] = time24.split(':')
  return `${Number(hour)}\u00a0h${minute === '00' ? '' : `\u00a0${minute}`}`
}

export function formatKickoff(
  iso: string,
  timeZone = zone,
): { time: string; clock: string; time24: string; day: string; monthDay: string; dateKey: string; weekday: string } {
  const date = parseUtc(iso)
  const weekday = bare(formatter(timeZone, 'weekday', { weekday: 'short' }).format(date))
  const monthDay = bare(formatter(timeZone, 'monthDay', { month: 'short', day: 'numeric' }).format(date))
  const time24 = formatter(timeZone, 'time24', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, 'en-GB').format(date)
  const clock = language() === 'fr' ? frenchClock(time24) : tidy(formatter(timeZone, 'clock', { hour: 'numeric', minute: '2-digit', hour12: true }).format(date))
  return {
    /** "7:30 AM EST", "19 h 30 HE". */
    time:
      language() === 'en'
        ? tidy(formatter(timeZone, 'time', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(date))
        : [clock, lettersShown(letters(date, timeZone))].filter(Boolean).join(' '),
    /** The same without the time zone, for tight spots. */
    clock,
    /** "19:30", for sorting and for the parts of a day. */
    time24,
    /** "Sat, Dec 26", or "sáb 26 dic", small so it fits inside a sentence. */
    day: language() === 'en' ? `${weekday}, ${monthDay}` : `${weekday} ${monthDay}`,
    monthDay,
    dateKey: formatter(timeZone, 'dateKey', { year: 'numeric', month: '2-digit', day: '2-digit' }, 'en-CA').format(date),
    weekday,
  }
}

/** "Today", "Tomorrow", "Yesterday" or "Sat, Dec 26", by the fan's own calendar. */
export function dayLabel(iso: string, now = new Date(), timeZone = zone): string {
  const { dateKey, day } = formatKickoff(iso, timeZone)
  const today = Date.parse(`${formatKickoff(now.toISOString(), timeZone).dateKey}T00:00:00Z`)
  const away = Math.round((Date.parse(`${dateKey}T00:00:00Z`) - today) / DAY_MS)
  return away === 0 ? t('Today') : away === 1 ? t('Tomorrow') : away === -1 ? t('Yesterday') : capital(day)
}

/** A calendar day (YYYY-MM-DD) in words: "December 21, 2026". */
export function longDay(day: string): string {
  return firstOf(formatter('UTC', 'longDay', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(`${day}T12:00:00Z`)))
}

/** "1 janvier" is "1er janvier". */
const firstOf = (text: string) => (language() === 'fr' ? text.replace(/^1 /, '1er ') : text)

/** The day out of Wikipedia's own note, "19:42, 20 December 2026 (UTC)" or "match played 20 December 2026", as the app writes days. */
export function wikiDay(note: string | null | undefined): string {
  const found = /(\d{1,2}) ([A-Z][a-z]+) (\d{4})/.exec(note ?? '')
  const at = found ? Date.parse(`${found[2]} ${found[1]}, ${found[3]} 12:00 UTC`) : NaN
  return Number.isNaN(at) ? '' : longDay(new Date(at).toISOString().slice(0, 10))
}

/** The same without the year: "December 21". */
export function monthAndDay(day: string): string {
  return firstOf(formatter('UTC', 'monthAndDay', { month: 'long', day: 'numeric' }).format(new Date(`${day}T12:00:00Z`)))
}

/** "Saturday, Dec 26", "Sábado 26 dic": the heading of a day. */
export function longWeekday(day: string): string {
  const { monthDay } = formatKickoff(`${day}T12:00:00Z`, 'UTC')
  return language() === 'en' ? `${weekdayOf(day, 'long')}, ${monthDay}` : `${weekdayOf(day, 'long')} ${monthDay}`
}

/** The name of a calendar day: "Saturday", or "Sat" for a small button. */
export function weekdayOf(day: string, width: 'long' | 'short'): string {
  return capital(bare(formatter('UTC', `weekday-${width}`, { weekday: width }).format(new Date(`${day}T12:00:00Z`))))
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

/** How long until something, or since: whole minutes, then hours, then days. */
function distance(ms: number): { n: number; unit: 'min' | 'hr' | 'days' } {
  const mins = Math.round(ms / 60000)
  if (mins < 60) return { n: mins, unit: 'min' }
  const hours = Math.round(mins / 60)
  return hours < 36 ? { n: hours, unit: 'hr' } : { n: Math.round(hours / 24), unit: 'days' }
}

/** Under the time of the next game: "In 3 hr". */
export function untilLabel(iso: string, now = new Date()): string {
  const { n, unit } = distance(Math.max(0, parseUtc(iso).getTime() - now.getTime()))
  if (unit === 'min') return n < 2 ? t('Starting now') : t('In {n} min', { n })
  return unit === 'hr' ? t('In {n} hr', { n }) : t('In {n} days', { n })
}

/** For the middle of a sentence: "just now", "5 min ago". */
export function agoLabel(iso: string, now = new Date()): string {
  const { n, unit } = distance(Math.max(0, now.getTime() - parseUtc(iso).getTime()))
  if (unit === 'min') return n < 2 ? t('just now') : t('{n} min ago', { n })
  return unit === 'hr' ? t('{n} hr ago', { n }) : t('{n} days ago', { n })
}
