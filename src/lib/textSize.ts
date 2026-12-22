/**
 * The phone's own text size, for a fan who reads better with larger letters.
 *
 * An iPhone tells a page about it in one way only: letters set in "-apple-system-body" are 17 points high at the
 * ordinary setting and grow with it. So we measure one, and enlarge every letter by as much. An Android phone does
 * this by itself. Twice the size is the most the pages are drawn for; the smallest settings change nothing, because
 * our smallest letters are small enough.
 */
const ORDINARY = 17
export const LARGEST = 2

/** From the measured height of the phone's letters to how much larger ours should be. */
export function scaleFor(measured: number): number {
  if (!Number.isFinite(measured) || measured <= 0) return 1
  return Math.round(Math.min(LARGEST, Math.max(1, measured / ORDINARY)) * 100) / 100
}

/** Rows that stand side by side at the ordinary size go under each other from here on. */
export type TextStep = 'large' | 'larger' | null
export const stepFor = (scale: number): TextStep => (scale >= 1.6 ? 'larger' : scale >= 1.2 ? 'large' : null)

/** An iPhone or an iPad. On a Mac the same letters are 13 points at every setting, and the browser has its own zoom. */
function onIPhone(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function measure(): number {
  const probe = document.createElement('span')
  probe.style.cssText = 'font: -apple-system-body; position: absolute; visibility: hidden; -webkit-text-size-adjust: 100%'
  probe.textContent = 'x'
  document.documentElement.append(probe)
  const size = Number.parseFloat(getComputedStyle(probe).fontSize)
  probe.remove()
  return size
}

function apply(): void {
  const scale = scaleFor(measure())
  const root = document.documentElement
  root.style.setProperty('-webkit-text-size-adjust', `${Math.round(scale * 100)}%`)
  const step = stepFor(scale)
  if (step) root.dataset.text = step
  else delete root.dataset.text
}

/** Before the first drawing, and again whenever the fan comes back from the phone's settings. */
export function followTextSize(): void {
  if (!onIPhone() || !CSS.supports('font', '-apple-system-body')) return
  apply()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') apply()
  })
  window.addEventListener('pageshow', apply)
}
