/**
 * The app's words, in the language of the fan.
 *
 * English is written where it is used: t('Hide scores'). That phrase is also the name its Spanish and its French are
 * kept under, in src/words/es.ts and fr.ts, and the type check refuses a phrase that is missing in either. Names that
 * come from the data source (countries, competitions, injuries) are in es-names.ts and fr-names.ts beside them, and
 * read through src/lib/names.ts.
 *
 * A bar tells two meanings of the same English apart: 'Off|game' reads "Off", and has a Spanish of its own.
 */
import type { SPANISH } from '../words/es'
import { smoothFrench, tied } from './french'

/** The languages the app speaks, and whose dates, times and numbers each one follows. */
const LOCALES = { en: 'en-US', es: 'es-MX', fr: 'fr-CA' } as const
export type Language = keyof typeof LOCALES
export const isLanguage = (value: unknown): value is Language => typeof value === 'string' && Object.hasOwn(LOCALES, value)
/** For what arrives from outside, such as "lang=fr" in an address. English when it is none of ours. */
export const languageOf = (value: unknown): Language => (isLanguage(value) ? value : 'en')

type Entry = string | readonly [one: string, many: string]
type Every = typeof SPANISH.phrases
/** A phrase that has its Spanish. */
export type Phrase = { [K in keyof Every]: Every[K] extends string ? K : never }[keyof Every]
/** A phrase that changes with a number, by its plural: '{n} games'. */
export type Counted = Exclude<keyof Every, Phrase>
/** A thing the app counts: "3 teams". */
export type Thing = keyof typeof SPANISH.things

/** Everything the app can say in one language. */
export interface Speech {
  phrases: Record<string, Entry>
  things: Record<string, readonly [one: string, many: string]>
  names: Record<'countries' | 'leagues' | 'teams' | 'zones' | 'terms', Record<string, string>>
}

export type Values = Record<string, string | number>

let current: Language = 'en'
let speech: Speech | null = null

/** Phrases asked for before a language was set. They would stay English for good, so `npm test` wants none. */
export const tooEarly: string[] = []
let ready = false

/** Set the language. The app does it before anything is drawn, the server before it writes anything. */
export function speak(language: Language, words: Speech | null = null): void {
  current = language
  speech = words
  ready = true
}

export function language(): Language {
  return current
}

/** For dates, times and numbers. */
export function locale(): string {
  return LOCALES[current]
}

/** A country by its French name: "Canada", "Canada (F)", "Mexique U20". */
const isCountry = (name: string) => Object.values(speech?.names.countries ?? {}).includes(name.replace(/ (U\d{2}|\(F\))/g, ''))

const fill = (text: string, values?: Values) =>
  values
    ? text.split(/(\{\w+\})/).reduce((out, part) => {
        if (!/^\{\w+\}$/.test(part)) return out + part
        const value = String(values[part.slice(1, -1)] ?? '')
        return current === 'fr' ? tied(out, value, part.slice(1, -1), isCountry) : out + value
      }, '')
    : text
/** Spanish says "a las 2:45" but "a la 1:45", and a sentence that ends in "p.m." takes no second full stop. French is in french.ts. */
const smooth = (text: string) => (current === 'fr' ? smoothFrench(text) : text.replace(/\blas (?=1:\d\d)/g, 'la ').replace(/\.m\.\.(?!\.)/g, '.m.'))
/** French counts nought and one as one: "0 match". */
const single = (n: number) => (current === 'fr' ? Math.abs(n) < 2 : n === 1)
const english = (phrase: string) => phrase.replace(/\|[\w ]+$/, '')

/** A phrase, with its blanks filled in: t('Kickoffs in {zone}', { zone: 'EST' }). */
export function t(phrase: Phrase, values?: Values): string {
  if (!ready) tooEarly.push(phrase)
  const own = speech?.phrases[phrase]
  return typeof own === 'string' ? smooth(fill(own, values)) : fill(english(phrase), values)
}

/** "Following: Canada", in French "Suivi : Canada". For a label and what follows it, put together where they are used. */
export const labelled = (label: string, text: string): string => `${label}${current === 'fr' ? '\u00a0' : ''}: ${text}`

/** A phrase that changes with a number: tn(3, 'Show it', 'Show them'). {n} is the number itself. */
export function tn(n: number, one: string, many: Counted, values?: Values): string {
  const own = speech?.phrases[many]
  const blanks = { n: number(n), ...values }
  return Array.isArray(own) ? smooth(fill(own[single(n) ? 0 : 1], blanks)) : fill(english(n === 1 ? one : many), blanks)
}

/** "1 competition", "2 competitions". */
export function count(n: number, one: Thing, many = `${one}s`): string {
  const own = speech?.things[one]
  return `${number(n)} ${own ? own[single(n) ? 0 : 1] : n === 1 ? one : many}`
}

/** A phrase out of a list the app carries (services, countries). `npm test` checks that each has its Spanish. */
export function said(text: string): string {
  const own = speech?.phrases[text]
  return typeof own === 'string' ? smooth(own) : text
}

/** A name in the fan's language, or nothing when the source's own will do. */
export function nameFor(kind: keyof Speech['names'], key: string): string | undefined {
  const list = speech?.names[kind]
  return list && Object.hasOwn(list, key) ? list[key] : undefined
}

/** The other way round, for what a fan types: the source's own name for something, by its name in the fan's language. */
export function sourceFor(kind: keyof Speech['names'], matches: (name: string) => boolean): string | undefined {
  const list = speech?.names[kind]
  return list && Object.keys(list).find((key) => matches(list[key]))
}

export function number(n: number): string {
  return n.toLocaleString(locale())
}

/** "7.81", or in French "7,81". `digits` says how many always show. */
export function decimal(n: number, digits = 0): string {
  return n.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: Math.max(digits, 2) })
}

/** "87%", in French "87 %". */
export function percent(n: number): string {
  return current === 'fr' ? `${number(n)}\u00a0%` : `${number(n)}%`
}

/** "1st", "22nd"; in Spanish "1.º"; in French "1er", "22e". */
export function ordinal(n: number): string {
  if (current === 'es') return `${n}.º`
  if (current === 'fr') return n === 1 ? '1er' : `${n}e`
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`
}

/** "Peacock, NBC or ViX". Spanish "o" turns into "u" before another o sound: "ViX u OneFootball". */
export function orList(names: string[]): string {
  if (names.length < 2) return names.join('')
  const last = names[names.length - 1]
  const or = { en: 'or', es: /^h?o/i.test(last) ? 'u' : 'o', fr: 'ou' }[current]
  return `${names.slice(0, -1).join(', ')} ${or} ${last}`
}

/** "3 teams, 1 player and 4 apps". Spanish "y" turns into "e" before another i sound: "Sky e izzi". */
export function andList(names: string[]): string {
  if (names.length < 2) return names.join('')
  const last = names[names.length - 1]
  const and = { en: 'and', es: /^h?i(?![aeo])/i.test(last) ? 'e' : 'y', fr: 'et' }[current]
  return `${names.slice(0, -1).join(', ')} ${and} ${last}`
}

/**
 * The same lists in parts, to draw each name its own way: orParts(['Peacock', 'NBC']) → [0, ' or ', 1], where a number
 * is the place of a name in the list.
 */
export function listParts(names: string[], join: (names: string[]) => string): (string | number)[] {
  const parts: (string | number)[] = []
  let rest = join(names)
  names.forEach((name, i) => {
    const at = rest.indexOf(name)
    if (at > 0) parts.push(rest.slice(0, at))
    parts.push(i)
    rest = rest.slice(at + name.length)
  })
  return rest ? [...parts, rest] : parts
}

/** For the start of a line: "sáb 26 dic" → "Sáb 26 dic". */
export function capital(text: string): string {
  return text.charAt(0).toLocaleUpperCase(locale()) + text.slice(1)
}
