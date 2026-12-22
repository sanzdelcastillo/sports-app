import { App } from '@capacitor/app'
import { Preferences } from '@capacitor/preferences'
import type { Country } from '../data/rights'
import type { DestinationId, Fixture } from '../domain/types'
import { calendarLink } from '../lib/calendarLink'
import { SITE_URL } from '../lib/site'
import { widgetPlan } from '../lib/widgetPlan'
import { isNative, platform } from './platform'

/** Read by ios/App/App/WidgetShelf.swift as the app leaves the screen. */
const PLAN_KEY = 'sfp.widget.v1'

/** Leave the widget the fan's next games. An iPhone thing: Android has no widget yet. */
export async function setWidget(fixtures: Fixture[], subscribed: DestinationId[], follows: string[], country: Country, timeZone: string | null): Promise<void> {
  if (platform() !== 'ios') return
  const link = calendarLink(follows, country, SITE_URL)
  const feed = link ? { url: `${SITE_URL}/api/kickoffs?${link.query}`, whole: link.left === 0 } : null
  await Preferences.set({ key: PLAN_KEY, value: JSON.stringify(widgetPlan(fixtures, subscribed, feed, timeZone)) })
}

/** The game in "pitchside://game/f123". */
export function gameInLink(url: string): string | null {
  return /^pitchside:\/\/game\/([\w-]+)$/.exec(url)?.[1] ?? null
}

/** Tapping a game on the widget opens that game. */
export function onWidgetTap(handler: (fixtureId: string) => void): void {
  if (!isNative()) return
  void App.addListener('appUrlOpen', ({ url }) => {
    const id = gameInLink(url)
    if (id) handler(id)
  })
}
