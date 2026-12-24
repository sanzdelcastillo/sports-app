import { PushNotifications } from '@capacitor/push-notifications'
import { getTeam } from '../data/teams'
import type { Country, VoiceChoice } from '../data/rights'
import { API_ORIGIN } from '../lib/site'
import { readJson, writeJson } from '../lib/storage'
import type { Language } from '../lib/words'
import type { NoteKind } from '../server/goalNotes'
import { alertsPermitted } from './alerts'
import { aboutPhone, LiveScore } from './liveScore'
import { platform } from './platform'

/**
 * Goal alerts. They cannot be filed ahead like kickoffs: our server has to see the goal and tell this phone. So it must
 * know the phone's address for this app, and which clubs to watch, and nothing else (api/_phones.js). Switched off, the
 * phone asks the server to forget both.
 */
export interface GoalChoice {
  kinds: NoteKind[]
  follows: string[]
  /** Games saved for later: not a word about them. */
  quiet: string[]
  hideScores: boolean
  country: Country
  voice: VoiceChoice | null
  language: Language
}

const TOLD_KEY = 'sfp.goalsTold.v1'
const OFFERED_KEY = 'sfp.goalsOffered.v1'
/** Told again after this long although nothing changed: the server forgets a phone it does not hear from. */
const TELL_AGAIN_MS = 7 * 86_400_000
const ADDRESS_WAIT_MS = 15_000

interface Told {
  token: string
  wish: string
  at: number
}

export async function goalsAddress(): Promise<string> {
  return (await aboutPhone()).practice ?? `${API_ORIGIN}/api/goals`
}

/** Whether the server can send goal alerts yet. The switches stay away until it can. */
export async function goalsOffered(): Promise<boolean> {
  if (platform() !== 'ios') return false
  try {
    const reply = await fetch(await goalsAddress(), { signal: AbortSignal.timeout(8000) })
    const on = reply.ok && ((await reply.json()) as { on?: boolean }).on === true
    writeJson(OFFERED_KEY, on)
    return on
  } catch {
    return readJson<boolean>(OFFERED_KEY, false)
  }
}

let address: string | null = null
let asking: Promise<string | null> | null = null

/**
 * The phone's address for this app, from Apple. The phone may get a new one at any time, so it is asked for once each
 * time the app starts, and before a fan touches the switches: whoever switches goals on may be gone a second later.
 */
export function myAddress(): Promise<string | null> {
  if (address) return Promise.resolve(address)
  asking ??= askApple().then((token) => {
    asking = null
    return (address = token)
  })
  return asking
}

async function askApple(): Promise<string | null> {
  const { practice } = await aboutPhone()
  return new Promise((done) => {
    const handles: Promise<{ remove: () => Promise<void> }>[] = []
    const finish = (token: string | null) => {
      clearTimeout(timer)
      for (const handle of handles) void handle.then((h) => h.remove())
      // A simulated iPhone often gets no address. On the practice server any will do.
      done(token ?? (practice ? 'f'.repeat(64) : null))
    }
    const timer = setTimeout(() => finish(null), practice ? 4000 : ADDRESS_WAIT_MS)
    handles.push(PushNotifications.addListener('registration', ({ value }) => finish(value)))
    handles.push(PushNotifications.addListener('registrationError', () => finish(null)))
    void PushNotifications.register().catch(() => finish(null))
  })
}

async function post(body: object): Promise<boolean> {
  return LiveScore.send({ url: await goalsAddress(), body }).then(
    ({ ok }) => ok,
    () => false,
  )
}

/** Ask the server to forget this phone. */
export async function leaveGoals(): Promise<void> {
  const told = readJson<Told | null>(TOLD_KEY, null)
  if (told && (await post({ token: told.token, forget: true }))) writeJson(TOLD_KEY, null)
}

/** What is on its way to the server right now. */
let telling = ''

/** Tell the server what this fan wants, when that has changed or was long ago. */
export async function tellGoals(choice: GoalChoice): Promise<void> {
  if (platform() !== 'ios') return
  if (!choice.kinds.length) return leaveGoals()
  const clubs = [...new Set(choice.follows.flatMap((id) => getTeam(id)?.providerId ?? []))]
  const token = await myAddress()
  if (!token) return
  const { test } = await aboutPhone()
  const wish = { clubs, quiet: choice.quiet, kinds: choice.kinds, hide: choice.hideScores, country: choice.country, voice: choice.voice, language: choice.language, test }
  const told = readJson<Told | null>(TOLD_KEY, null)
  const text = JSON.stringify(wish)
  if (telling === text || (told?.token === token && told.wish === text && Date.now() - told.at < TELL_AGAIN_MS)) return
  telling = text
  if (await post({ token, ...wish })) writeJson(TOLD_KEY, { token, wish: text, at: Date.now() } satisfies Told)
  if (telling === text) telling = ''
}

/** Whether the phone lets the app ring. It is one permission for every kind of alert. */
export const goalsPermitted = alertsPermitted

/** Tapping a goal alert opens that game. */
export function onGoalTap(handler: (fixtureId: string) => void): void {
  if (platform() !== 'ios') return
  void PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
    const id = (notification.data as { fixtureId?: unknown } | undefined)?.fixtureId
    if (typeof id === 'string') handler(id)
  })
}
