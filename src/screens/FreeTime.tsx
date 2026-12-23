import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BackLink } from '../components/BackLink'
import { GameCardSkeleton, GuideRow } from '../components/GameCard'
import { Sign } from '../components/Sign'
import { WhyItMatters } from '../components/WhyItMatters'
import { WorthIt } from '../components/WorthIt'
import { getTeam } from '../data/teams'
import { accessFor, servicesHere } from '../data/watch'
import type { Fixture } from '../domain/types'
import { aboutFive, aboutWhen, picksFor, type TimePick } from '../lib/freeTime'
import { matchupOf } from '../lib/names'
import { dayLabel, formatKickoff } from '../lib/time'
import { useDays } from '../lib/useDay'
import { t, type Phrase } from '../lib/words'
import { fixtureById } from '../services/fixtures'
import { dayFromNow } from '../services/tonight'
import { useAppState } from '../stores/AppState'

const HOUR_MS = 3_600_000
const LENGTHS: { hours: number; label: Phrase; title: Phrase }[] = [
  { hours: 1, label: '1 hour', title: 'I have one hour' },
  { hours: 2, label: '2 hours', title: 'I have two hours' },
  { hours: 3, label: '3 hours', title: 'I have three hours' },
]
const SHOWN = 5

const dayKey = (at: number) => formatKickoff(new Date(at).toISOString()).dateKey
const clockOf = (at: number) => formatKickoff(new Date(at).toISOString()).clock
const whenOf = (at: number) => {
  return dayKey(at) === dayFromNow(0) ? clockOf(at) : `${dayLabel(new Date(at).toISOString())}, ${clockOf(at)}`
}

function fitLine({ fixture, fit, saved, minute, ends }: TimePick, now: boolean): string {
  const time = formatKickoff(aboutWhen(ends)).clock
  if (saved && fit === 'whole') return now ? t('You saved this one. Start it now and it ends about {time}.', { time }) : t('You saved this one. Start it then and it ends about {time}.', { time })
  if (fit === 'whole') return t('The whole game fits. It ends about {time}.', { time })
  if (fit === 'rest') {
    const on = fixture.status === 'live' ? t('Already on.') : t('It starts before you are free.')
    return `${on} ${minute === null ? t('You would see the second half.') : t('You would come in at about minute {n}.', { n: aboutFive(minute) })}`
  }
  const until = minute === null ? t('You would see the first half.') : t('You would see it until about minute {n}.', { n: aboutFive(minute) })
  return saved ? `${t('You saved this one.')} ${until}` : until
}

/** The best game for the time a fan has, on what they already pay for. */
export function FreeTime() {
  const { subscribed, follows, watchLater, week } = useAppState()
  const [params, setParams] = useSearchParams()
  const hours = LENGTHS.find((l) => String(l.hours) === params.get('hours'))?.hours ?? 2
  // The moment this page opened, so that nothing on it moves while the fan reads.
  const [opened] = useState(() => Date.now())
  const starts = useMemo(() => {
    // Every hour of today and tomorrow.
    const first = Math.ceil((opened + 5 * 60_000) / HOUR_MS) * HOUR_MS
    return Array.from({ length: 48 }, (_, i) => first + i * HOUR_MS).filter((at) => dayKey(at) <= dayFromNow(1, new Date(opened)))
  }, [opened])
  const chosen = Number(params.get('from'))
  const from = starts.includes(chosen) ? chosen : opened
  const now = from === opened
  const set = (next: { hours?: number; from?: number }) => {
    const h = next.hours ?? hours
    const f = 'from' in next ? next.from : now ? undefined : from
    setParams({ ...(h === 2 ? {} : { hours: String(h) }), ...(f ? { from: String(f) } : {}) }, { replace: true })
  }

  const days = [...new Set([dayKey(from), dayKey(from + hours * HOUR_MS)])]
  const { games, failed, retry } = useDays(days)

  const picks = useMemo(() => {
    if (!games) return null
    const canWatch = (f: Fixture) => ['owned', 'free'].includes(accessFor(f, subscribed).state)
    const kept = watchLater.map((id) => fixtureById(id, week.fixtures)).filter((f): f is Fixture => f?.status === 'final')
    return picksFor(games.filter(canWatch), kept, follows, from, hours)
  }, [games, subscribed, follows, watchLater, week.fixtures, from, hours])

  /** When nothing fits: the first game after the fan's time begins. */
  const after = useMemo(
    () => (games ?? []).filter((f) => f.status === 'scheduled' && Date.parse(f.kickoffUtc) > from && ['owned', 'free'].includes(accessFor(f, subscribed).state)).sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc))[0],
    [games, from, subscribed],
  )

  const title = t(LENGTHS.find((l) => l.hours === hours)!.title)
  const here = { to: `/two-hours${params.size ? `?${params}` : ''}`, name: title }
  const row = (pick: TimePick, first = false) => (
    <div key={pick.fixture.id} className="time-pick">
      <GuideRow fixture={pick.fixture} subscribed={subscribed} from={here} />
      <p className="time-fit">{fitLine(pick, now)}</p>
      {pick.saved ? <WorthIt fixture={pick.fixture} /> : null}
      {first ? <WhyItMatters fixture={pick.fixture} /> : null}
    </div>
  )

  return (
    <div>
      <AppHeader />
      <BackLink from={{ to: '/', name: t('My Week') }} />
      <h1 className="page-title">{title}</h1>
      <p className="disclaimer">{t('The best game for the time you have, on what you already pay for. Your teams come first.')}</p>

      <div className="view-toggle theme-toggle time-toggle" role="group" aria-label={t('How long you have')}>
        {LENGTHS.map((l) => (
          <button key={l.hours} type="button" className={`view-tab${l.hours === hours ? ' on' : ''}`} aria-pressed={l.hours === hours} onClick={() => set({ hours: l.hours })}>
            {t(l.label)}
          </button>
        ))}
      </div>
      <label className="time-from">
        <span>{t('Starting')}</span>
        <span className="picker">
          <select value={now ? 'now' : String(from)} onChange={(e) => set({ from: e.target.value === 'now' ? undefined : Number(e.target.value) })}>
            <option value="now">{t('Now')}</option>
            {starts.map((at) => (
              <option key={at} value={at}>
                {whenOf(at)}
              </option>
            ))}
          </select>
        </span>
      </label>

      {servicesHere(subscribed).length ? null : (
        <Link className="card add-apps" to="/watch">
          <span>
            <strong>{t('Tell Pitchside what you pay for')}</strong>
            <span className="option-sub">{t('Until then this page can only show the free games.')}</span>
          </span>
          <span className="add-apps-go">
            {t('Add my apps')} <Sign>›</Sign>
          </span>
        </Link>
      )}

      {failed ? (
        <div className="card empty">
          <h2>{t("These games didn't load")}</h2>
          <p>{t('Check your connection and try again.')}</p>
          <button type="button" className="cta" onClick={retry}>
            {t('Try again')}
          </button>
        </div>
      ) : !picks ? (
        <div className="stack" aria-busy="true" aria-label={t('Loading the games…')}>
          <GameCardSkeleton />
          <GameCardSkeleton />
        </div>
      ) : picks.length === 0 ? (
        <div className="card quiet-week">
          <h2>{t('Nothing fits')}</h2>
          <p>
            {after
              ? t('The next game on what you have is {game}, {when}.', { game: matchupOf(getTeam(after.homeTeamId), getTeam(after.awayTeamId)), when: whenOf(Date.parse(after.kickoffUtc)) })
              : t('There is no game on what you have in that time. Save games for later, and they will show up here.')}
          </p>
        </div>
      ) : (
        <>
          <h2 className="date-head">{t('Watch this')}</h2>
          {row(picks[0], true)}
          {picks.length > 1 ? (
            <>
              <h2 className="date-head">{t('Or one of these')}</h2>
              {picks.slice(1, SHOWN).map((pick) => row(pick))}
            </>
          ) : null}
        </>
      )}
      <Link className="text-btn row-link" to="/tonight">
        {t('Every game on your apps')} <Sign>›</Sign>
      </Link>
    </div>
  )
}
