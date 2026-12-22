import { readJson, writeJson } from './storage'
import { language, speak, t, type Language } from './words'

/** English, Spanish, or whatever the phone is set to. */
export type LanguageChoice = 'system' | Language

/** Each under its own name, for people who cannot read the other one. */
export const LANGUAGES: { id: Language; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'es', name: 'Español' },
]

const KEY = 'sfp.language.v1'

export function readLanguage(): LanguageChoice {
  const saved = readJson<string>(KEY, 'system')
  return saved === 'en' || saved === 'es' ? saved : 'system'
}

/** The first language on the phone's own list that the app speaks. */
export function phoneLanguage(list: readonly string[] = typeof navigator === 'undefined' ? [] : (navigator.languages ?? [navigator.language])): Language {
  const known = list.map((one) => one.slice(0, 2).toLowerCase()).find((one) => one === 'en' || one === 'es')
  return known === 'es' ? 'es' : 'en'
}

const wanted = (choice: LanguageChoice): Language => (choice === 'system' ? phoneLanguage() : choice)

/** Call once before the first render. The Spanish is fetched only by those who read it. */
export async function initLanguage(): Promise<void> {
  if (wanted(readLanguage()) === 'es') {
    try {
      speak('es', (await import('../words/es')).SPANISH)
    } catch {
      speak('en') // no connection and no saved copy: English beats an empty page
    }
  } else speak('en')
  document.documentElement.lang = language()
  document.title = t('Pitchside: your week in soccer')
}

/** Keep the choice, and start the app again when that changes its words. */
export function chooseLanguage(choice: LanguageChoice): void {
  writeJson(KEY, choice)
  if (wanted(choice) !== language()) window.location.reload()
}
