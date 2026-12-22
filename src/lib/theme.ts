import { readJson, writeJson } from './storage'

/** Light paper, dark paper, or whatever the phone is set to. */
export type ThemeChoice = 'system' | 'light' | 'dark'

const KEY = 'sfp.theme.v1'
export const PAPER = { light: '#F3EFE4', dark: '#0E1411' } as const
const listeners = new Set<(resolved: 'light' | 'dark') => void>()

export function readTheme(): ThemeChoice {
  const saved = readJson<string>(KEY, 'system')
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

function phoneIsDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function resolveTheme(choice: ThemeChoice = readTheme()): 'light' | 'dark' {
  return choice === 'system' ? (phoneIsDark() ? 'dark' : 'light') : choice
}

/** Put the theme on <html> and match the browser / status bar colour to the page. */
export function applyTheme(choice: ThemeChoice = readTheme()): void {
  if (typeof document === 'undefined') return
  const resolved = resolveTheme(choice)
  document.documentElement.dataset.theme = resolved
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', PAPER[resolved])
  listeners.forEach((fn) => fn(resolved))
}

export function setTheme(choice: ThemeChoice): void {
  writeJson(KEY, choice)
  applyTheme(choice)
}

/** Native shell hooks in here to recolour the status bar. */
export function onThemeChange(fn: (resolved: 'light' | 'dark') => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Call once before the first render; follows the phone when the choice is "Match phone". */
export function initTheme(): void {
  applyTheme()
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
  const query = window.matchMedia('(prefers-color-scheme: dark)')
  const onChange = () => {
    if (readTheme() === 'system') applyTheme('system')
  }
  if (typeof query.addEventListener === 'function') query.addEventListener('change', onChange)
  else query.addListener?.(onChange)
}
