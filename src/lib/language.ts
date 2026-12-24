import { readJson, writeJson } from './storage'
import { isLanguage, language, speak, t, type Language, type Speech } from './words'

/** English, Spanish, French, or whatever the phone is set to. */
export type LanguageChoice = 'system' | Language

/** Each under its own name, for people who cannot read the other one. */
export const LANGUAGES: { id: Language; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'es', name: 'Español' },
  { id: 'fr', name: 'Français' },
]

const KEY = 'sfp.language.v1'

export function readLanguage(): LanguageChoice {
  const saved = readJson<string>(KEY, 'system')
  return isLanguage(saved) ? saved : 'system'
}

/** The first language on the phone's own list that the app speaks. */
export function phoneLanguage(list: readonly string[] = typeof navigator === 'undefined' ? [] : (navigator.languages ?? [navigator.language])): Language {
  return list.map((one) => one.slice(0, 2).toLowerCase()).find(isLanguage) ?? 'en'
}

const wanted = (choice: LanguageChoice): Language => (choice === 'system' ? phoneLanguage() : choice)

/** The words of a language, fetched only by those who read it. */
const WORDS: Record<Exclude<Language, 'en'>, () => Promise<Speech>> = {
  es: async () => (await import('../words/es')).SPANISH,
  fr: async () => (await import('../words/fr')).FRENCH,
}

/** Call once before the first render. */
export async function initLanguage(): Promise<void> {
  const chosen = wanted(readLanguage())
  if (chosen === 'en') speak('en')
  else {
    try {
      speak(chosen, await WORDS[chosen]())
    } catch {
      speak('en') // no connection and no saved copy: English beats an empty page
    }
  }
  document.documentElement.lang = language()
  document.title = t('Pitchside: your week in soccer')
}

/** Keep the choice, and start the app again when that changes its words. */
export function chooseLanguage(choice: LanguageChoice): void {
  writeJson(KEY, choice)
  if (wanted(choice) !== language()) window.location.reload()
}
