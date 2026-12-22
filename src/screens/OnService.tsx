import { useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BackLink } from '../components/BackLink'
import { GameCardSkeleton, GuideRow, type CameFrom } from '../components/GameCard'
import { Sign } from '../components/Sign'
import { accessVia, currentBook, placeName, providerOf, providers, servicesHere, type Access, type Provider } from '../data/watch'
import type { DestinationId, Fixture } from '../domain/types'
import { leagueShort } from '../lib/names'
import { dayLabel } from '../lib/time'
import { useChosenInView } from '../lib/useChosenInView'
import { useDays } from '../lib/useDay'
import { said, t } from '../lib/words'
import { anythingFree, daysAhead, freeOn, shownOn, weekendDays } from '../services/tonight'
import { useAppState } from '../stores/AppState'

interface Line {
  fixture: Fixture
  /** Named on the line: the free outlet, on the page of free games. */
  via?: Access
  /** What the second row of buttons sorts by: the free outlet, or the competition. */
  group: string
}

/** The buttons at the top: free games, then what the fan has, then everything else they could have. */
function useServices(chosen: string): { yours: Provider[]; others: Provider[] } {
  const { subscribed } = useAppState()
  return useMemo(() => {
    const mine = new Set(servicesHere(subscribed))
    const shown = (p: Provider) => p.kind === 'subscription' || p.kind === 'bundle'
    const yours = providers().filter((p) => mine.has(p.id) && p.kind !== 'free')
    const others = providers().filter((p) => !mine.has(p.id) && (shown(p) || p.id === chosen))
    return { yours, others }
  }, [subscribed, chosen])
}

function byDay(lines: Line[]): [string, Line[]][] {
  const days = new Map<string, Line[]>()
  for (const line of lines) {
    const day = dayLabel(line.fixture.kickoffUtc)
    days.set(day, [...(days.get(day) ?? []), line])
  }
  return [...days]
}

/** Everything one app shows in the next days, or every game that is free. */
export function OnService() {
  const { id = 'free' } = useParams()
  const { subscribed, toggleSubscription, country } = useAppState()
  const navigate = useNavigate()
  const state = useLocation().state as { from?: CameFrom } | null
  const [params, setParams] = useSearchParams()
  const free = id === 'free'
  const service = free ? undefined : providerOf(id as DestinationId)
  const weekend = (params.get('when') ?? (free ? 'weekend' : 'week')) === 'weekend'
  const [group, setGroup] = useState('')
  const { games, failed, retry } = useDays(weekend ? weekendDays() : daysAhead())
  const { yours, others } = useServices(id)
  const chips = useChosenInView(`${id}${country}`)

  const plan = useMemo(() => {
    if (!games) return null
    if (free) {
      const lines = games.flatMap<Line>((fixture) => {
        const outlet = freeOn(fixture)
        return outlet ? [{ fixture, via: accessVia(outlet), group: outlet.shortName }] : []
      })
      return { lines, maybe: [] }
    }
    const { sure, maybe } = shownOn(games, id as DestinationId)
    return { lines: sure.map<Line>((fixture) => ({ fixture, group: leagueShort(fixture.leagueId) })), maybe }
  }, [games, free, id])

  const groups = useMemo(() => {
    const sizes = new Map<string, number>()
    for (const line of plan?.lines ?? []) sizes.set(line.group, (sizes.get(line.group) ?? 0) + 1)
    return [...sizes].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [plan])

  if ((!free && !service) || (free && !anythingFree())) return <Navigate to="/watch" replace />

  const name = service ? said(service.shortName) : ''
  const title = free ? (weekend ? t('Free this weekend') : t('Free this week')) : weekend ? t('{service} this weekend', { service: name }) : t('{service} this week', { service: name })
  const chosen = groups.some(([one]) => one === group) ? group : ''
  const lines = (plan?.lines ?? []).filter((line) => !chosen || line.group === chosen)
  const here = `/on/${id}${params.size ? `?${params}` : ''}`
  const mine = service ? [service.id] : []
  const go = (to: string) => {
    setGroup('')
    navigate(`/on/${to}${params.has('when') ? `?${params}` : ''}`, { replace: true, state })
  }
  const show = (when: 'week' | 'weekend') => setParams({ when }, { replace: true, state })

  const button = (to: string, label: string) => (
    <button key={to} type="button" role="tab" aria-selected={id === to} className={`league-chip${id === to ? ' on' : ''}`} onClick={() => go(to)}>
      {label}
    </button>
  )

  return (
    <div>
      <AppHeader />
      <BackLink from={state?.from ?? { to: '/watch', name: t('Apps') }} />
      <h1 className="page-title">{title}</h1>
      <p className="disclaimer">
        {free
          ? t('Games on free apps, and on broadcast TV you can get with an antenna.')
          : service!.kind === 'bundle'
            ? t('Every game on the channels that {service} carries.', { service: name })
            : t('Every game {service} shows, whoever is playing.', { service: name })}
      </p>

      <div className="league-chips" role="tablist" aria-label={t('Choose an app')} ref={chips}>
        {anythingFree() ? button('free', t('Free')) : null}
        {yours.map((p) => button(p.id, said(p.shortName)))}
        {others.length ? <span className="chip-rule" aria-hidden="true" /> : null}
        {others.map((p) => button(p.id, said(p.shortName)))}
      </div>

      <div className="view-toggle two" role="group" aria-label={t('Which days')}>
        <button type="button" className={`view-tab${weekend ? ' on' : ''}`} aria-pressed={weekend} onClick={() => show('weekend')}>
          {t('Weekend')}
        </button>
        <button type="button" className={`view-tab${weekend ? '' : ' on'}`} aria-pressed={!weekend} onClick={() => show('week')}>
          {t('7 days')}
        </button>
      </div>

      {failed ? (
        <div className="card empty">
          <h2>{t("These games didn't load")}</h2>
          <p>{t('Check your connection and try again.')}</p>
          <button type="button" className="cta" onClick={retry}>
            {t('Try again')}
          </button>
        </div>
      ) : !plan ? (
        <div className="stack" aria-busy="true" aria-label={t('Loading the games…')}>
          <GameCardSkeleton />
          <GameCardSkeleton />
          <GameCardSkeleton />
        </div>
      ) : (
        <>
          {groups.length > 1 ? (
            <div className="league-chips service-chips" role="tablist" aria-label={free ? t('Filter by app') : t('Filter by competition')}>
              <button type="button" role="tab" aria-selected={!chosen} className={`league-chip${chosen ? '' : ' on'}`} onClick={() => setGroup('')}>
                {t('All')} {plan.lines.length}
              </button>
              {groups.map(([one, n]) => (
                <button key={one} type="button" role="tab" aria-selected={chosen === one} className={`league-chip${chosen === one ? ' on' : ''}`} onClick={() => setGroup(one)}>
                  {one} {n}
                </button>
              ))}
            </div>
          ) : null}

          {lines.length === 0 ? (
            <div className="card quiet-week">
              <h2>{free ? t('Nothing free that we know of') : t('Nothing on {service} that we know of', { service: name })}</h2>
              <p>{plan.maybe.length ? t('Some games below could still land there.') : t('Channels are often named only a few days before the game.')}</p>
              {weekend ? (
                <button type="button" className="cta secondary" onClick={() => show('week')}>
                  {t('See the next 7 days')} <Sign>›</Sign>
                </button>
              ) : null}
            </div>
          ) : (
            byDay(lines).map(([day, list]) => (
              <section key={day} className="day-group">
                <div className="date-head">{day}</div>
                {list.map((line) => (
                  <GuideRow key={line.fixture.id} fixture={line.fixture} subscribed={mine} via={line.via} from={{ to: here, name: title }} />
                ))}
              </section>
            ))
          )}

          {plan.maybe.length && !chosen ? (
            <details className="channel-list elsewhere" open={lines.length === 0}>
              <summary>
                {currentBook().perGame ? t('Channel not set yet') : t('Maybe on {service}', { service: name })} · {plan.maybe.length}
                <span className="channel-hint">
                  {currentBook().perGame
                    ? t('{service} may get these. The broadcaster decides about a week ahead.', { service: name })
                    : t('{service} shares this competition with another service, so check which one has the game.', { service: name })}
                </span>
              </summary>
              {plan.maybe.map((fixture) => (
                <GuideRow key={fixture.id} fixture={fixture} subscribed={mine} from={{ to: here, name: title }} />
              ))}
            </details>
          ) : null}

          {service && service.kind !== 'free' && !subscribed.includes(service.id) ? (
            <div className="card option-row have-it">
              <span>
                <strong>{t('Do you have {service}?', { service: name })}</strong>
                <span className="option-sub">{t('Add it, and its games count as yours all over the app.')}</span>
              </span>
              <button type="button" className="toggle" aria-label={`${t('Add')} ${said(service.name)}`} aria-pressed={false} onClick={() => toggleSubscription(service.id)}>
                {t('Add')}
              </button>
            </div>
          ) : null}

          <p className="lock-note">
            {currentBook().perGame
              ? t("Channels come from each game's own listing, or from the competition's usual home when there is none yet. They can change, so check before kickoff.")
              : t('Shown by who has each competition in {place}. Channels can change, so check before kickoff.', { place: placeName() })}
          </p>
        </>
      )}
    </div>
  )
}
