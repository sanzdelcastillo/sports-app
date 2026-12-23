import { LocalNotifications } from '@capacitor/local-notifications'
import type { DestinationId, Fixture } from '../domain/types'
import { ALERT_LEAD_MINUTES, alertTime, alertWords, eveningNotes, notificationId } from '../lib/alertText'
import { t } from '../lib/words'
import { isNative } from './platform'

export { ALERT_LEAD_MINUTES, notificationId }
const CHANNEL_ID = 'kickoffs'
/** iOS holds at most 64 waiting alerts for one app. */
const MOST = 60

/** Which alerts the fan switched on. */
export interface AlertChoice {
  /** Fifteen minutes before each game. */
  kickoffs: boolean
  /** The evening before a game that starts early. */
  evenings: boolean
}

export async function alertsPermitted(): Promise<boolean> {
  if (!isNative()) return false
  const current = await LocalNotifications.checkPermissions()
  if (current.display === 'granted') return true
  const asked = await LocalNotifications.requestPermissions()
  return asked.display === 'granted'
}

/**
 * Schedule one notification per upcoming followed game, 15 minutes before kickoff, and one the evening before a morning
 * with early games; drop any we scheduled before that no longer apply.
 */
export async function scheduleAlerts(fixtures: Fixture[], subscribed: DestinationId[], choice: AlertChoice): Promise<number> {
  if (!isNative()) return 0
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: t('Kickoff alerts'),
      description: t('15 minutes before your teams play'),
      importance: 4,
    })
  } catch {
    /* iOS has no channels */
  }

  const now = Date.now()
  const evenings = choice.evenings ? eveningNotes(fixtures, subscribed, now) : []
  const wanted = choice.kickoffs ? fixtures.filter((f) => f.status === 'scheduled' && alertTime(f).getTime() > now).slice(0, MOST - evenings.length) : []

  const pending = await LocalNotifications.getPending()
  const keep = new Set([...wanted.map((f) => notificationId(f.id)), ...evenings.map((e) => e.id)])
  const stale = pending.notifications.filter((n) => !keep.has(n.id)).map((n) => ({ id: n.id }))
  if (stale.length) await LocalNotifications.cancel({ notifications: stale })

  if (keep.size === 0) return 0
  const beforeKickoff = wanted.map((f) => {
    const { title, body, matchup } = alertWords(f, subscribed)
    const at = alertTime(f)
    // `at` and `matchup` let the iPhone tell, while the app is closed, that a game has moved (KickoffRefresh.swift).
    return { id: notificationId(f.id), title, body, at, extra: { fixtureId: f.id, at: at.toISOString(), matchup } }
  })
  const theEveningBefore = evenings.map(({ id, title, body, at, fixtureId, about }) => ({ id, title, body, at, extra: { fixtureId, at: at.toISOString(), about } }))
  await LocalNotifications.schedule({
    notifications: [...beforeKickoff, ...theEveningBefore].map(({ at, ...note }) => ({
      ...note,
      schedule: { at, allowWhileIdle: true },
      channelId: CHANNEL_ID,
      // Without a name here an iPhone shows the alert in silence; an unknown name plays its usual sound.
      sound: 'default',
    })),
  })
  return keep.size
}

export async function cancelAllAlerts(): Promise<void> {
  if (!isNative()) return
  const pending = await LocalNotifications.getPending()
  if (pending.notifications.length) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) })
  }
}

/** Tapping a kickoff alert opens that game. */
export function onAlertTap(handler: (fixtureId: string) => void): void {
  if (!isNative()) return
  void LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
    const id = (event.notification.extra as { fixtureId?: string } | undefined)?.fixtureId
    if (id) handler(id)
  })
}
