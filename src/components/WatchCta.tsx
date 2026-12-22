import { accessFor, type Access } from '../data/watch'
import type { AccessState, DestinationId, Fixture, WatchAvailability, WatchDestination } from '../domain/types'
import { openExternal } from '../native/external'
import { CheckIcon } from './icons'

export function WatchCta({
  fixture,
  subscribed,
  wide = false,
  compact = false,
}: {
  fixture: Fixture
  subscribed: DestinationId[]
  wide?: boolean
  compact?: boolean
}) {
  const access = accessFor(fixture, subscribed)
  const dest = { url: access.openUrl }
  const label =
    access.state === 'unknown'
      ? 'Find where to watch ↗'
      : access.state === 'free'
        ? `Watch free on ${access.openName} ↗`
        : access.state === 'missing'
          ? `Check ${access.openName} ↗`
          : access.state === 'pending'
            ? 'See the options ↗'
            : `Open in ${access.openName} ↗`

  const size = wide ? ' wide' : compact ? ' compact' : ''

  return (
    <a
      className={`cta glass-pill${size}`}
      href={dest.url}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void openExternal(dest.url)
      }}
    >
      {label}
    </a>
  )
}

/** Just the app's name and an arrow, for a guide where every line has one. */
export function OpenButton({ access }: { access: Access }) {
  const mine = access.state === 'owned' || access.state === 'free'
  return (
    <a
      className={`cta guide-open${mine ? '' : ' secondary'}`}
      href={access.openUrl}
      target="_blank"
      rel="noreferrer"
      aria-label={mine ? `Open in ${access.openName}` : `Check ${access.openName}`}
      onClick={(event) => {
        event.preventDefault()
        void openExternal(access.openUrl)
      }}
    >
      <span>{access.openName}</span>
      {access.state === 'free' ? <span className="guide-free">Free</span> : null}
    </a>
  )
}

export function AvailabilityBadge({
  availability,
}: {
  availability: WatchAvailability
}) {
  const label =
    availability === 'live'
      ? 'LIVE'
      : availability === 'replay'
        ? 'Replay'
        : availability === 'upcoming'
          ? 'Upcoming'
          : 'Unknown'
  const tone =
    availability === 'live' ? 'live' : availability === 'unknown' || availability === 'upcoming' ? 'ghost' : ''
  return (
    <span className={`badge ${tone}`.trim()}>
      {availability === 'live' ? <span className="pulse-dot" aria-hidden="true" /> : null}
      {label}
    </span>
  )
}

export function MatchStatusBadge({ status }: { status: Fixture['status'] }) {
  if (status === 'live') {
    return (
      <span className="badge live">
        <span className="pulse-dot" aria-hidden="true" />
        LIVE
      </span>
    )
  }
  if (status === 'final') return <span className="badge">Final</span>
  if (status === 'scheduled') return <span className="badge ghost">Upcoming</span>
  return <span className="badge ghost">Unknown</span>
}

/**
 * One chip that answers "can I reach this?" from the user's own service list.
 * Green = a service they ticked. Cyan = free. Outlined = they'd need it. Muted = unknown.
 */
export function AccessChip({
  fixture,
  subscribed,
}: {
  fixture: Fixture
  subscribed: DestinationId[]
}) {
  const access = accessFor(fixture, subscribed)
  const tone: Record<AccessState, string> = {
    owned: 'access-owned',
    free: 'access-free',
    missing: 'access-missing',
    pending: 'access-pending',
    unknown: 'ghost',
  }
  return (
    <span className={`badge ${tone[access.state]}`} title={access.destination.note}>
      {access.state === 'owned' ? <CheckIcon width={12} height={12} aria-hidden="true" /> : null}
      {access.label}
    </span>
  )
}

export function OwnedChip({ owned }: { owned: boolean }) {
  return (
    <span className="badge chip-owned">
      {owned ? <CheckIcon width={12} height={12} aria-hidden="true" /> : null}
      {owned ? 'In your apps' : 'Not in your apps'}
    </span>
  )
}

export function isOwnedDestination(id: DestinationId, subscribed: DestinationId[]): boolean {
  return id !== 'unknown' && subscribed.includes(id)
}

/** The chip on one row of the Watch tab: yours (and through what), Spanish, selected games, or not yours. */
export function RouteChips({ dest }: { dest: WatchDestination }) {
  return (
    <>
      {dest.kind === 'free' ? (
        <span className="badge access-free">Free</span>
      ) : dest.some ? (
        <span className="badge ghost">Selected games</span>
      ) : dest.owned ? (
        <span className="badge chip-owned">
          <CheckIcon width={12} height={12} aria-hidden="true" />
          {dest.via ? `With your ${dest.via.shortName}` : 'In your apps'}
        </span>
      ) : (
        <span className="badge chip-owned">Not in your apps</span>
      )}
      {dest.es ? <span className="badge ghost">Spanish</span> : null}
    </>
  )
}
