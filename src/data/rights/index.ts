import { CA } from './ca'
import { MX } from './mx'
import type { Country, RightsBook, Voice } from './types'
import { US } from './us'

export type { Country, Provider, RightsBook, Route, Voice } from './types'

export const BOOKS: Record<Country, RightsBook> = { us: US, ca: CA, mx: MX }
export const COUNTRIES: Country[] = ['us', 'ca', 'mx']

export function isCountry(value: unknown): value is Country {
  return typeof value === 'string' && value in BOOKS
}

/** The commentary a fan would rather hear, or whichever comes. */
export type VoiceChoice = Voice | 'any'

export function isVoice(value: unknown): value is VoiceChoice {
  return value === 'en' || value === 'es' || value === 'fr' || value === 'any'
}

const MEXICO = /^America\/(Mexico_City|Cancun|Merida|Monterrey|Matamoros|Chihuahua|Ciudad_Juarez|Ojinaga|Mazatlan|Bahia_Banderas|Hermosillo|Tijuana|Ensenada|Santa_Isabel)$|^Mexico\//
const CANADA =
  /^America\/(Toronto|Montreal|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Glace_Bay|Goose_Bay|Iqaluit|Nipigon|Thunder_Bay|Rainy_River|Rankin_Inlet|Resolute|Pangnirtung|Swift_Current|Whitehorse|Yellowknife|Inuvik|Dawson|Dawson_Creek|Fort_Nelson|Creston|Cambridge_Bay|Atikokan|Blanc-Sablon)$|^Canada\//

/** A first guess from the phone's time zone, for the welcome screen to offer. The fan has the last word. */
export function guessCountry(timeZone: string): Country {
  return MEXICO.test(timeZone) ? 'mx' : CANADA.test(timeZone) ? 'ca' : 'us'
}
