import { LocalNotifications } from '@capacitor/local-notifications'
import type { DestinationId, Fixture } from '../domain/types'
import { ALERT_LEAD_MINUTES, alertTime, alertWords, notificationId } from '../lib/alertText'
import { t } from '../lib/words'
import { isNative } from './platform'

export { ALERT_LEAD_MINUTES, notificationId }
const CHANNEL_ID = 'kickoffs'

export async function alertsPermitted(): Promise<boolean> {
  if (!isNative()) return false
  const current = await LocalNotifications.checkPermissions()
  if (current.display === 'granted') return true
  const asked = await LocalNotifications.requestPermissions()
  return asked.display === 'granted'
}

/**
 * Schedule one notification per upcoming followed game, 15 minutes before kickoff,
 * and drop any we scheduled before that no longer apply.
 */
export async function scheduleKickoffAlerts(fixtures: Fixture[], subscribed: DestinationId[]): Promise<number> {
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
  const wanted = fixtures
    .filter((f) => f.status === 'scheduled' && alertTime(f).getTime() > now)
    .slice(0, 60)

  const pending = await LocalNotifications.getPending()
  const keep = new Set(wanted.map((f) => notificationId(f.id)))
  const stale = pending.notifications.filter((n) => !keep.has(n.id)).map((n) => ({ id: n.id }))
  if (stale.length) await LocalNotifications.cancel({ notifications: stale })

  if (wanted.length === 0) return 0
  await LocalNotifications.schedule({
    notifications: wanted.map((f) => {
      const { title, body, matchup } = alertWords(f, subscribed)
      const at = alertTime(f)
      return {
        id: notificationId(f.id),
        title,
        body,
        schedule: { at, allowWhileIdle: true },
        channelId: CHANNEL_ID,
        // Without a name here an iPhone shows the alert in silence; an unknown name plays its usual sound.
        sound: 'default',
        // `at` and `matchup` let the iPhone tell, while the app is closed, that a game has moved (KickoffRefresh.swift).
        extra: { fixtureId: f.id, at: at.toISOString(), matchup },
      }
    }),
  })
  return wanted.length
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
