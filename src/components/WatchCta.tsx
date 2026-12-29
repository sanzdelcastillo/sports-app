import { accessFor, openTarget, type Access } from '../data/watch'
import type { AccessState, DestinationId, Fixture, WatchAvailability, WatchDestination } from '../domain/types'
import { t } from '../lib/words'
import { openService } from '../native/external'
import { useAppState } from '../stores/AppState'
import { CheckIcon } from './icons'
import { Sign } from './Sign'

/** The game's own page on the service, when there is one. That page shows the score, so not while the fan is hiding it. */
function useDoor(fixture: Fixture, door: { url: string; page?: string }): string {
  const { hideScores, isRevealed, isSavedForLater } = useAppState()
  const covered = (hideScores && !isRevealed(fixture.id)) || isSavedForLater(fixture.id)
  return door.page && !covered ? door.page : door.url
}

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
  const url = useDoor(fixture, { url: access.openUrl, page: access.gameUrl })
  const label =
    access.state === 'unknown'
      ? t('Find where to watch')
      : access.state === 'free'
        ? t('Watch free on {service}', { service: access.openName })
        : access.state === 'missing'
          ? t('Check {service}', { service: access.openName })
          : access.state === 'pending'
            ? access.usual
              ? t('Check {service}', { service: access.openName })
              : t('See the options')
            : t('Open in {service}', { service: access.openName })

  const size = wide ? ' wide' : compact ? ' compact' : ''

  return (
    <a
      className={`cta glass-pill${size}`}
      href={url}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => {
        event.stopPropagation()
        openService(event, url)
      }}
    >
      {label} <Sign>↗</Sign>
    </a>
  )
}

/** Just the app's name and an arrow, for a guide where every line has one. */
export function OpenButton({ fixture, access }: { fixture: Fixture; access: Access }) {
  const mine = access.state === 'owned' || access.state === 'free'
  const url = useDoor(fixture, { url: access.openUrl, page: access.gameUrl })
  return (
    <a
      className={`cta guide-open${mine ? '' : ' secondary'}`}
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label={mine ? t('Open in {service}', { service: access.openName }) : t('Check {service}', { service: access.openName })}
      onClick={(event) => openService(event, url)}
    >
      <span>{access.openName}</span>
      {access.state === 'free' ? <span className="guide-free">{t('Free')}</span> : null}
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
      ? t('LIVE')
      : availability === 'replay'
        ? t('Replay')
        : availability === 'upcoming'
          ? t('Upcoming')
          : t('Unknown')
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
        {t('LIVE')}
      </span>
    )
  }
  if (status === 'final') return <span className="badge">{t('Final')}</span>
  if (status === 'scheduled') return <span className="badge ghost">{t('Upcoming')}</span>
  return <span className="badge ghost">{t('Unknown')}</span>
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
      {owned ? t('In your apps') : t('Not in your apps')}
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
        <span className="badge access-free">{t('Free')}</span>
      ) : dest.some ? (
        <span className="badge ghost">{t('Selected games')}</span>
      ) : dest.owned ? (
        <span className="badge chip-owned">
          <CheckIcon width={12} height={12} aria-hidden="true" />
          {dest.via ? t('With your {package}', { package: dest.via.shortName }) : t('In your apps')}
        </span>
      ) : (
        <span className="badge chip-owned">{t('Not in your apps')}</span>
      )}
      {dest.es ? <span className="badge ghost">{t('Spanish')}</span> : null}
    </>
  )
}

/** One outlet on the Watch tab. */
export function OutletLink({ fixture, dest }: { fixture: Fixture; dest: WatchDestination }) {
  const open = openTarget(dest)
  const url = useDoor(fixture, open)
  return (
    <a className="deep-link" href={url} target="_blank" rel="noreferrer" onClick={(event) => openService(event, url)}>
      {dest.id === 'unknown' ? t('Search for it') : t('Open {service}', { service: open.shortName })} <Sign>↗</Sign>
    </a>
  )
}
