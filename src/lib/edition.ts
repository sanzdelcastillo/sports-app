import { isNative } from '../native/platform'

/**
 * What a copy of the app shows. Headlines, player photos and club crests belong to other people. This copy can do
 * without them: the owner may decide to leave them out of the stores, or a store may ask for it.
 */
export interface Edition {
  /** The News section, and the headlines on a player's page. */
  news: boolean
  /** Photos of players; without them, initials and shirt numbers. */
  photos: boolean
  /** Club crests; without them, each club's letters on its color. */
  crests: boolean
}

export type EditionName = 'full' | 'store' | 'plain'

export const EDITIONS: Record<EditionName, Edition> = {
  full: { news: true, photos: true, crests: true },
  store: { news: false, photos: false, crests: true },
  plain: { news: false, photos: false, crests: false },
}

/** The edition that goes into the App Store and Google Play. To decide, change this one word and build the app again. */
const IN_THE_STORES: EditionName = 'full'

const KEY = 'sfp.edition'
const isEdition = (name: unknown): name is EditionName => typeof name === 'string' && Object.hasOwn(EDITIONS, name)

/**
 * The website shows everything. Opened with "?edition=store" it shows what the stores would get, in that tab only and
 * until the tab is closed or "?edition=full" is asked for.
 */
function pick(): EditionName {
  const built: unknown = import.meta.env?.VITE_EDITION
  if (isEdition(built)) return built
  if (typeof window === 'undefined') return 'full'
  if (isNative()) return IN_THE_STORES
  try {
    const asked = new URLSearchParams(window.location.search).get('edition')
    if (isEdition(asked)) window.sessionStorage.setItem(KEY, asked)
    const kept = window.sessionStorage.getItem(KEY)
    return isEdition(kept) ? kept : 'full'
  } catch {
    return 'full' // a browser that keeps nothing
  }
}

export const edition: EditionName = pick()
export const shows: Edition = EDITIONS[edition]

/** True while the website is showing what the stores would get. */
export const isPreview = edition !== 'full' && typeof window !== 'undefined' && !isNative() && !isEdition(import.meta.env?.VITE_EDITION)

/** Leave the preview: the whole app again, from its first page. */
export function leavePreview(): void {
  try {
    window.sessionStorage.removeItem(KEY)
  } catch {
    // nothing was kept
  }
  window.location.assign('/')
}
