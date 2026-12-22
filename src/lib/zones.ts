import type { Country } from '../data/rights'

/**
 * The places a fan can pick when they want kickoffs in another time than their phone's. One place for each clock that
 * matters to people who follow soccer, under the names people use, and every other zone the phone knows at the end.
 */
export interface ZoneGroup {
  name: string
  zones: { id: string; label: string }[]
}

type Row = [id: string, label: string]

const UNITED_STATES: Row[] = [
  ['America/New_York', 'Eastern · New York, Miami'],
  ['America/Chicago', 'Central · Chicago, Houston'],
  ['America/Denver', 'Mountain · Denver'],
  ['America/Phoenix', 'Arizona · Phoenix'],
  ['America/Los_Angeles', 'Pacific · Los Angeles, Seattle'],
  ['America/Anchorage', 'Alaska · Anchorage'],
  ['Pacific/Honolulu', 'Hawaii · Honolulu'],
  ['America/Puerto_Rico', 'Puerto Rico · San Juan'],
]

const CANADA: Row[] = [
  ['America/Toronto', 'Eastern · Toronto, Montreal'],
  ['America/Winnipeg', 'Central · Winnipeg'],
  ['America/Regina', 'Saskatchewan · Regina'],
  ['America/Edmonton', 'Mountain · Calgary, Edmonton'],
  ['America/Vancouver', 'Pacific · Vancouver'],
  ['America/Halifax', 'Atlantic · Halifax'],
  ['America/St_Johns', 'Newfoundland · St. John’s'],
]

const MEXICO: Row[] = [
  ['America/Mexico_City', 'Mexico City, Guadalajara, Monterrey'],
  ['America/Cancun', 'Cancún'],
  ['America/Mazatlan', 'Mazatlán, La Paz'],
  ['America/Hermosillo', 'Hermosillo'],
  ['America/Ciudad_Juarez', 'Ciudad Juárez'],
  ['America/Tijuana', 'Tijuana'],
]

const ELSEWHERE: [name: string, rows: Row[]][] = [
  [
    'Caribbean and Central America',
    [
      ['America/Santo_Domingo', 'Santo Domingo'],
      ['America/Havana', 'Havana'],
      ['America/Jamaica', 'Kingston'],
      ['America/Port_of_Spain', 'Port of Spain'],
      ['America/Guatemala', 'Guatemala City'],
      ['America/El_Salvador', 'San Salvador'],
      ['America/Tegucigalpa', 'Tegucigalpa'],
      ['America/Costa_Rica', 'San José, Costa Rica'],
      ['America/Panama', 'Panama City'],
    ],
  ],
  [
    'South America',
    [
      ['America/Bogota', 'Bogotá'],
      ['America/Caracas', 'Caracas'],
      ['America/Guayaquil', 'Quito, Guayaquil'],
      ['America/Lima', 'Lima'],
      ['America/La_Paz', 'La Paz, Bolivia'],
      ['America/Santiago', 'Santiago'],
      ['America/Asuncion', 'Asunción'],
      ['America/Buenos_Aires', 'Buenos Aires'],
      ['America/Montevideo', 'Montevideo'],
      ['America/Sao_Paulo', 'São Paulo, Rio de Janeiro'],
    ],
  ],
  [
    'Europe',
    [
      ['Europe/London', 'London, Dublin'],
      ['Europe/Lisbon', 'Lisbon'],
      ['Atlantic/Canary', 'Canary Islands'],
      ['Europe/Madrid', 'Madrid, Barcelona'],
      ['Europe/Paris', 'Paris'],
      ['Europe/Brussels', 'Brussels, Amsterdam'],
      ['Europe/Berlin', 'Berlin, Munich'],
      ['Europe/Rome', 'Rome, Milan'],
      ['Europe/Stockholm', 'Stockholm, Copenhagen, Oslo'],
      ['Europe/Warsaw', 'Warsaw'],
      ['Europe/Athens', 'Athens'],
      ['Europe/Kiev', 'Kyiv'],
      ['Europe/Istanbul', 'Istanbul'],
      ['Europe/Moscow', 'Moscow'],
    ],
  ],
  [
    'Africa and the Middle East',
    [
      ['Africa/Casablanca', 'Casablanca'],
      ['Africa/Abidjan', 'Abidjan, Accra, Dakar'],
      ['Africa/Lagos', 'Lagos, Algiers, Tunis'],
      ['Africa/Cairo', 'Cairo'],
      ['Africa/Johannesburg', 'Johannesburg'],
      ['Africa/Nairobi', 'Nairobi'],
      ['Asia/Riyadh', 'Riyadh, Doha'],
      ['Asia/Dubai', 'Dubai'],
    ],
  ],
  [
    'Asia and Oceania',
    [
      ['Asia/Karachi', 'Karachi'],
      ['Asia/Calcutta', 'Mumbai, Delhi'],
      ['Asia/Dhaka', 'Dhaka'],
      ['Asia/Bangkok', 'Bangkok'],
      ['Asia/Jakarta', 'Jakarta'],
      ['Asia/Singapore', 'Singapore, Kuala Lumpur'],
      ['Asia/Hong_Kong', 'Hong Kong'],
      ['Asia/Shanghai', 'Shanghai, Beijing'],
      ['Asia/Manila', 'Manila'],
      ['Asia/Seoul', 'Seoul'],
      ['Asia/Tokyo', 'Tokyo'],
      ['Australia/Perth', 'Perth'],
      ['Australia/Brisbane', 'Brisbane'],
      ['Australia/Sydney', 'Sydney, Melbourne'],
      ['Pacific/Auckland', 'Auckland'],
    ],
  ],
]

/** Newer phones spell a few zones another way. */
const SAME: Record<string, string> = {
  'America/Argentina/Buenos_Aires': 'America/Buenos_Aires',
  'Asia/Kolkata': 'Asia/Calcutta',
  'Europe/Kyiv': 'Europe/Kiev',
}

/** True for a zone this phone can work with. */
export function isZone(value: unknown): value is string {
  if (typeof value !== 'string' || !value) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value })
    return true
  } catch {
    return false
  }
}

const LISTED = new Map<string, string>([...UNITED_STATES, ...CANADA, ...MEXICO, ...ELSEWHERE.flatMap(([, rows]) => rows)])

/** One place to call a zone by: "Madrid", "Santo Domingo", "New York". */
export function cityOf(zone: string): string {
  const label = LISTED.get(SAME[zone] ?? zone)
  if (label) return label.replace(/^.* · /, '').replace(/, .*$/, '')
  return zone.slice(zone.lastIndexOf('/') + 1).replace(/_/g, ' ')
}

let rest: ZoneGroup['zones'] | null = null
/** Zones the phone knows that are not in the lists above: "Kathmandu (Asia)". */
function otherZones(): ZoneGroup['zones'] {
  if (rest) return rest
  let all: string[] = []
  try {
    all = Intl.supportedValuesOf('timeZone')
  } catch {
    /* an older phone: the lists above are all it offers */
  }
  rest = all
    .filter((id) => id.includes('/') && !/^(Etc|Antarctica)\//.test(id) && !LISTED.has(SAME[id] ?? id))
    .map((id) => ({ id, label: `${cityOf(id)} (${id.slice(0, id.indexOf('/'))})` }))
    .sort((a, b) => a.label.localeCompare(b.label))
  return rest
}

/** Everything to choose from, the fan's own country first. `keep` is always among them. */
export function zoneGroups(country: Country, keep: string | null = null): ZoneGroup[] {
  const home: Record<Country, [string, Row[]]> = { us: ['United States', UNITED_STATES], ca: ['Canada', CANADA], mx: ['Mexico', MEXICO] }
  const order = [country, ...(['us', 'ca', 'mx'] as const).filter((c) => c !== country)]
  const groups = [...order.map((c) => home[c]), ...ELSEWHERE].map(([name, rows]) => ({
    name,
    zones: rows.filter(([id]) => isZone(id)).map(([id, label]) => ({ id, label })),
  }))
  const more = otherZones()
  const missing = keep && !LISTED.has(keep) && !more.some((z) => z.id === keep) ? [{ id: keep, label: cityOf(keep) }] : []
  return [...groups, { name: 'More places', zones: [...missing, ...more] }].filter((g) => g.zones.length)
}
