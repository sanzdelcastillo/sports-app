import { Link } from 'react-router-dom'
import { getTeam } from '../data/teams'
import { accessFor, type Access } from '../data/watch'
import type { DestinationId, Fixture, Team } from '../domain/types'
import { leagueShort, matchupOf, teamName } from '../lib/names'
import { spokenGame } from '../lib/spoken'
import { scoreLabel } from '../lib/status'
import { dayLabel, formatKickoff, untilLabel } from '../lib/time'
import { labelled, said, t } from '../lib/words'
import { useAppState } from '../stores/AppState'
import { BookmarkIcon } from './icons'
import { LiveClock, liveClockLabel } from './LiveClock'
import { Sign } from './Sign'
import { TeamCrest } from './TeamCrest'
import { AccessChip, OpenButton, WatchCta } from './WatchCta'
import { WhyItMatters } from './WhyItMatters'

/** "6:30" and "PM EST". An offset like "GMT+1" is left off: the top of the page says whose clock it is, and the column is narrow. */
function splitTime(time: string): { clock: string; rest: string } {
  const i = time.indexOf(' ')
  if (i === -1) return { clock: time, rest: '' }
  return { clock: time.slice(0, i), rest: time.slice(i + 1).replace(/ (GMT|UTC)[+-].*$/, '') }
}

function useMasked(fixture: Fixture): boolean {
  const { hideScores, isRevealed, isSavedForLater } = useAppState()
  // A game saved for later never leaks its score, whatever the global setting says.
  return ((hideScores && !isRevealed(fixture.id)) || isSavedForLater(fixture.id)) && fixture.status !== 'scheduled'
}

/** What the big card is showing, in a word: a finished game is a result, never "next up". */
export function featuredKicker(fixture: Fixture, masked = false): string {
  const day = dayLabel(fixture.kickoffUtc)
  const league = leagueShort(fixture.leagueId)
  if (fixture.status === 'live') return `${t('Live')} · ${league}`
  if (fixture.status === 'final') return `${masked ? t('Played') : t('Last result')} · ${day} · ${league}`
  if (fixture.status === 'postponed') return `${said(fixture.statusDetail ?? 'Postponed')} · ${league}`
  return `${t('Next up')} · ${day} · ${league}`
}

/** "Full time" in the short form the game earned: after extra time and penalties say so. */
function fullTime(fixture: Fixture, masked: boolean): string {
  if (masked) return t('Played')
  return said(fixture.statusDetail === 'AET' || fixture.statusDetail === 'Pens' ? fixture.statusDetail : 'FT')
}

export function ChangeBadge({ fixtureId }: { fixtureId: string }) {
  const { changeFor } = useAppState()
  const change = changeFor(fixtureId)
  if (!change) return null
  if (change.kind === 'postponed') return <span className="badge warn">{t('Postponed')}</span>
  const was = change.from ? formatKickoff(change.from) : null
  return (
    <span className="badge moved" title={was ? t('Was {day} {time}', { day: was.day, time: was.time }) : undefined}>
      {was ? t('Moved, was {time}', { time: was.time }) : t('Moved')}
    </span>
  )
}

export function SaveLaterButton({ fixture, compact = false }: { fixture: Fixture; compact?: boolean }) {
  const { isSavedForLater, toggleWatchLater } = useAppState()
  const fixtureId = fixture.id
  const saved = isSavedForLater(fixtureId)
  const game = matchupOf(getTeam(fixture.homeTeamId), getTeam(fixture.awayTeamId))
  return (
    <button
      type="button"
      className={`icon-btn${compact ? ' compact' : ''}`}
      aria-label={labelled(saved ? t('Remove from catch up later') : t('Save to catch up later'), game)}
      aria-pressed={saved}
      title={saved ? t('Saved. The score stays hidden until you mark it watched') : t('Save for later and hide the score')}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        toggleWatchLater(fixtureId)
      }}
    >
      <BookmarkIcon width={compact ? 16 : 20} height={compact ? 16 : 20} filled={saved} />
    </button>
  )
}

/** Left column of a listing row: kickoff, live minute, or FT. */
function When({ fixture, masked }: { fixture: Fixture; masked: boolean }) {
  const kick = formatKickoff(fixture.kickoffUtc)
  if (fixture.status === 'postponed') {
    return (
      <div className="when when-off">
        <span className="when-clock">{said(fixture.statusDetail ?? 'Postponed')}</span>
        <span className="when-rest">{kick.weekday}</span>
      </div>
    )
  }
  if (fixture.status === 'live') {
    return (
      <div className="when when-live">
        <LiveClock fixture={fixture} className="when-clock" />
        {liveClockLabel(fixture).text === t('LIVE|clock') ? null : <span className="when-rest">{t('live')}</span>}
      </div>
    )
  }
  if (fixture.status === 'final') {
    return (
      <div className="when when-ft">
        <span className="when-clock">{fullTime(fixture, masked)}</span>
        <span className="when-rest">{kick.weekday}</span>
      </div>
    )
  }
  const { clock, rest } = splitTime(kick.time)
  return (
    <div className="when">
      <span className="when-clock">{clock}</span>
      <span className="when-rest">{rest}</span>
    </div>
  )
}

function TeamLine({
  team,
  score,
  status,
  masked,
  size = 'sm',
}: {
  team?: Team
  score: number | null
  status: Fixture['status']
  masked: boolean
  size?: 'sm' | 'md'
}) {
  const showScore = status !== 'scheduled'
  return (
    <div className="team-line">
      <TeamCrest team={team} size={size === 'md' ? 'md' : 'sm'} />
      <span className="team-name">{teamName(team) || '—'}</span>
      {showScore ? (
        <span className={`team-score${masked ? ' masked' : ''}`} aria-label={masked ? t('Score hidden') : undefined}>
          {masked ? '·' : scoreLabel(score, status)}
        </span>
      ) : null}
    </div>
  )
}

function Rail({ fixture, subscribed }: { fixture: Fixture; subscribed: DestinationId[] }) {
  return (
    <div className="fixture-rail">
      <span className="mono-label">{leagueShort(fixture.leagueId)}</span>
      <AccessChip fixture={fixture} subscribed={subscribed} />
      <ChangeBadge fixtureId={fixture.id} />
      {fixture.mustWatch ? (
        <span className="badge must star" role="img" aria-label={t('Must-watch')} title={t('Must-watch')}>
          ★
        </span>
      ) : null}
    </div>
  )
}

function Actions({ fixture, subscribed }: { fixture: Fixture; subscribed: DestinationId[] }) {
  return (
    <div className="fixture-actions">
      <SaveLaterButton fixture={fixture} compact />
      <WatchCta fixture={fixture} subscribed={subscribed} compact />
    </div>
  )
}

/** Programme-style listing row: kickoff on the left, teams stacked, actions beneath. */
export function GameRow({ fixture, subscribed }: { fixture: Fixture; subscribed: DestinationId[] }) {
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)
  const masked = useMasked(fixture)

  return (
    <article className="fixture">
      <Link to={`/game/${fixture.id}`} className="fixture-main" aria-label={spokenGame(fixture, { masked, where: accessFor(fixture, subscribed).label })}>
        <When fixture={fixture} masked={masked} />
        <div className="fixture-body">
          <Rail fixture={fixture} subscribed={subscribed} />
          <TeamLine team={home} score={fixture.homeScore} status={fixture.status} masked={masked} />
          <TeamLine team={away} score={fixture.awayScore} status={fixture.status} masked={masked} />
        </div>
      </Link>
      <Actions fixture={fixture} subscribed={subscribed} />
    </article>
  )
}

/** Where "back" leads from a game opened out of a list. */
export interface CameFrom {
  to: string
  name: string
}

/** A line in a TV guide: when, who, and one button to the right app. For long lists where the app is the point. */
export function GuideRow({
  fixture,
  subscribed,
  from,
  via,
}: {
  fixture: Fixture
  subscribed: DestinationId[]
  from?: CameFrom
  /** The one outlet to name, where the list is about outlets and not about what the fan has. */
  via?: Access
}) {
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)
  const masked = useMasked(fixture)
  const access = via ?? accessFor(fixture, subscribed)
  // The button names the app to open; the line above the clubs adds the channel inside it, or the other possible app.
  const where = access.either || via ? access.where : access.destination.shortName
  const channel = where === access.openName ? '' : ` · ${where}`

  return (
    <article className="fixture guide-row">
      <Link to={`/game/${fixture.id}`} state={from ? { from } : undefined} className="fixture-main" aria-label={spokenGame(fixture, { masked, where: via ? via.label : access.label })}>
        <When fixture={fixture} masked={masked} />
        <div className="fixture-body">
          <span className="mono-label guide-league">
            {leagueShort(fixture.leagueId)}
            {channel}
          </span>
          <TeamLine team={home} score={fixture.homeScore} status={fixture.status} masked={masked} />
          <TeamLine team={away} score={fixture.awayScore} status={fixture.status} masked={masked} />
        </div>
      </Link>
      {via?.destination.antenna ? (
        <span className="guide-open antenna">
          <span>{access.openName}</span>
          <span className="guide-free">{t('Antenna')}</span>
        </span>
      ) : (
        <OpenButton fixture={fixture} access={access} />
      )}
    </article>
  )
}

/** The big card at the top of My Week: a live game on deep green, the next one on paper. */
export function FeaturedGame({ fixture, subscribed }: { fixture: Fixture; subscribed: DestinationId[] }) {
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)
  const masked = useMasked(fixture)
  const kick = formatKickoff(fixture.kickoffUtc)
  const { clock, rest } = splitTime(kick.time)

  return (
    <article className={`featured${fixture.status === 'live' ? '' : ' on-paper'}`}>
      <Link to={`/game/${fixture.id}`} className="featured-main" aria-label={spokenGame(fixture, { masked, where: accessFor(fixture, subscribed).label })}>
        <div className="featured-top">
          <span className="featured-kicker">{featuredKicker(fixture, masked)}</span>
          <div className="badges">
            <AccessChip fixture={fixture} subscribed={subscribed} />
            <ChangeBadge fixtureId={fixture.id} />
            {fixture.mustWatch ? <span className="badge must"><Sign>★</Sign> {t('Must-watch')}</span> : null}
          </div>
        </div>
        <div className="featured-grid">
          <div className="featured-when">
            {fixture.status === 'live' ? (
              <LiveClock fixture={fixture} className="featured-clock" />
            ) : fixture.status === 'final' ? (
              <span className="featured-clock">{fullTime(fixture, masked)}</span>
            ) : (
              <>
                <span className="featured-clock">{clock}</span>
                <span className="featured-rest">{rest}</span>
                {fixture.status === 'scheduled' ? <span className="featured-rest">{untilLabel(fixture.kickoffUtc)}</span> : null}
              </>
            )}
          </div>
          <div className="featured-teams">
            <TeamLine team={home} score={fixture.homeScore} status={fixture.status} masked={masked} size="md" />
            <TeamLine team={away} score={fixture.awayScore} status={fixture.status} masked={masked} size="md" />
          </div>
        </div>
        {fixture.venue ? <div className="featured-venue">{fixture.venue}</div> : null}
      </Link>
      <Actions fixture={fixture} subscribed={subscribed} />
      <WhyItMatters fixture={fixture} />
    </article>
  )
}

/** Side-by-side scoreboard used on the game page. */
export function Scoreboard({
  fixture,
  size = 'sm',
  names = 'short',
}: {
  fixture: Fixture
  size?: 'sm' | 'lg'
  names?: 'short' | 'full'
}) {
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)
  const kick = formatKickoff(fixture.kickoffUtc)
  const masked = useMasked(fixture)
  const crestSize = size === 'lg' ? 'lg' : 'sm'
  const showRecords = names === 'full' || Boolean(fixture.awayRecord || fixture.homeRecord)
  // Before kickoff the hour stands alone: there is no score to show, not even a dash.
  const counting = fixture.status === 'live' || fixture.status === 'final'

  const centre =
    fixture.status === 'live' ? (
      <LiveClock fixture={fixture} />
    ) : fixture.status === 'final' ? (
      masked ? t('Played') : fixture.statusDetail === 'AET' ? t('After extra time') : fixture.statusDetail === 'Pens' ? t('After penalties') : t('Full time')
    ) : fixture.status === 'postponed' ? (
      said(fixture.statusDetail ?? 'Postponed')
    ) : (
      kick.time
    )

  return (
    <div className={`scoreboard ${size}`} role="img" aria-label={spokenGame(fixture, { masked })}>
      <div className="scoreboard-clock-row">
        {counting ? (
          <span className={`score${masked ? ' masked' : ''}`} aria-label={masked ? t('Score hidden') : undefined}>
            {masked ? '·' : scoreLabel(fixture.homeScore, fixture.status)}
          </span>
        ) : null}
        <span className={counting ? 'clock' : 'clock alone'}>{centre}</span>
        {counting ? (
          <span className={`score${masked ? ' masked' : ''}`} aria-label={masked ? t('Score hidden') : undefined}>
            {masked ? '·' : scoreLabel(fixture.awayScore, fixture.status)}
          </span>
        ) : null}
      </div>
      <div className="scoreboard-teams">
        <div className="side">
          <TeamCrest team={home} size={crestSize} />
          <div className={names === 'full' ? 'name' : 'abbr'}>{names === 'full' ? teamName(home) : home?.shortName}</div>
          {showRecords && fixture.homeRecord ? <div className="record">{fixture.homeRecord}</div> : null}
        </div>
        <div className="side">
          <TeamCrest team={away} size={crestSize} />
          <div className={names === 'full' ? 'name' : 'abbr'}>{names === 'full' ? teamName(away) : away?.shortName}</div>
          {showRecords && fixture.awayRecord ? <div className="record">{fixture.awayRecord}</div> : null}
        </div>
      </div>
    </div>
  )
}

export function GameCardSkeleton() {
  return (
    <div className="fixture skeleton-card" aria-hidden="true">
      <div className="skeleton-line when" />
      <div className="skeleton-body">
        <div className="skeleton-line rail" />
        <div className="skeleton-line team" />
        <div className="skeleton-line team" />
      </div>
    </div>
  )
}
