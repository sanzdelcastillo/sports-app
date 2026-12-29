/**
 * What the services cost, for "My soccer bill". Each is the cheapest plan that has the service's live soccer, paid month
 * to month, before tax and without introductory offers. A service that sells no price of its own (cable, Sky, the beIN
 * channel in the U.S.) is left out, and the app says so instead of guessing.
 *
 * Checked against the services' own pages and announcements, and price guides from December 2026 where those do not
 * open: change `reviewedOn` with every new reading. The morning check asks for one when it is two months old.
 */
import type { DestinationId } from '../domain/types'
import type { Country } from './rights'

export interface Price {
  monthly: number
  /** The plan by name, where a cheaper one has no live soccer. */
  plan?: string
}

export interface PriceList {
  currency: 'USD' | 'CAD' | 'MXN'
  reviewedOn: string
  of: Partial<Record<DestinationId, Price>>
}

export const PRICES: Record<Country, PriceList> = {
  us: {
    currency: 'USD',
    reviewedOn: '2026-12-22',
    of: {
      peacock: { monthly: 12.99, plan: 'Premium' },
      'paramount-plus': { monthly: 8.99, plan: 'Essential' },
      'espn-plus': { monthly: 13.99, plan: 'ESPN Select' },
      'espn-unlimited': { monthly: 31.99 },
      'apple-tv-mls': { monthly: 14.99 },
      fox: { monthly: 19.99 },
      'hbo-max': { monthly: 18.49, plan: 'Standard' },
      univision: { monthly: 6.99, plan: 'ViX Premium' },
      dazn: { monthly: 34.99 },
      'bein-connect': { monthly: 5.99 },
      fanatiz: { monthly: 9.99 },
      'prime-video': { monthly: 8.99 },
      netflix: { monthly: 8.99 },
      'youtube-tv': { monthly: 89.99 },
      'hulu-live': { monthly: 99.99 },
      fubo: { monthly: 88.99, plan: 'Pro' },
      'sling-orange': { monthly: 45.99 },
      'sling-blue': { monthly: 45.99 },
      directv: { monthly: 94.99 },
    },
  },
  ca: {
    currency: 'CAD',
    reviewedOn: '2026-12-22',
    of: {
      dazn: { monthly: 34.99 },
      'dazn-plus': { monthly: 54.99 },
      fubo: { monthly: 31.49, plan: 'Fubo Sports' },
      tsn: { monthly: 24.99, plan: 'TSN Standard' },
      'tsn-plus': { monthly: 29.99 },
      sportsnet: { monthly: 34.99 },
      'apple-tv-mls': { monthly: 14.99 },
    },
  },
  mx: {
    currency: 'MXN',
    reviewedOn: '2026-12-22',
    of: {
      univision: { monthly: 149 },
      fox: { monthly: 225 },
      'hbo-max': { monthly: 179 },
      'disney-plus': { monthly: 339 },
      'prime-video': { monthly: 129 },
      'apple-tv-mls': { monthly: 199 },
      netflix: { monthly: 139 },
    },
  },
}
