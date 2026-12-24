import { registerPlugin } from '@capacitor/core'
import type { Country } from '../data/rights'
import type { Language } from '../lib/words'
import type { LiveState } from '../server/goalNotes'
import { platform } from './platform'

/** Our own half on the iPhone: ios/App/App/LiveScorePlugin.swift. */
interface LiveScorePlugin {
  about(): Promise<AboutPhone>
  show(game: LockGame & { state: LiveState; tell: { url: string; lock: LockNote } }): Promise<void>
  hide(which: { game: string }): Promise<void>
  /** Sent by the phone and not by the page, which sleeps as soon as the fan leaves the app. */
  send(note: { url: string; body: object }): Promise<{ ok: boolean }>
}

export interface AboutPhone {
  /** A copy from Xcode, which Apple reaches through a door of its own. */
  test: boolean
  /** This iPhone can show a score on its lock screen, and the fan lets it. */
  lockScreen: boolean
  /** The games it shows now. */
  showing: string[]
  /** On a simulated iPhone: the practice server to ask instead of ours (.github/iphone/server.py). */
  practice?: string
}

/** What our server must know to keep a score right. The phone adds the address that Apple makes for it (api/_phones.js). */
export interface LockNote {
  game: string
  test: boolean
  hide: boolean
  country: Country
  language: Language
}

/** What stays the same on the lock screen while a game is on, in the fan's own words. */
export interface LockGame {
  game: string
  home: string
  away: string
  homeShort: string
  awayShort: string
  colors: [string, string]
  league: string
  /** "Peacock". Empty while nobody has said. */
  channel: string
  /** Said when the server has been silent for a while. */
  old: string
  /** Said in place of the score when the fan hides scores. */
  hidden: string
}

export const LiveScore = registerPlugin<LiveScorePlugin>('LiveScore')

const NONE: AboutPhone = { test: false, lockScreen: false, showing: [] }

export async function aboutPhone(): Promise<AboutPhone> {
  if (platform() !== 'ios') return NONE
  return LiveScore.about().catch(() => NONE)
}
