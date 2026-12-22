import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BackLink } from '../components/BackLink'
import { GameCardSkeleton, GuideRow } from '../components/GameCard'
import { GuideLinks } from '../components/GuideLinks'
import { Sign } from '../components/Sign'
import { coverageFor, currentBook, placeName, servicesHere } from '../data/watch'
import type { Fixture } from '../domain/types'
import { formatKickoff, zoneName } from '../lib/time'
import { useChosenInView } from '../lib/useChosenInView'
import { useDay } from '../lib/useDay'
import { count, t, type Phrase } from '../lib/words'
import { dayChip, dayFromNow, dayName, dayWord, DAYS_AHEAD, evening, serviceOf, whenWord } from '../services/tonight'
import { useAppState } from '../stores/AppState'

/** Live games, then the day in three parts, so a full Saturday can be read at a glance. */
function parts(fixtures: Fixture[]): [Phrase, Fixture[]][] {
  const groups = new Map<Phrase, Fixture[]>()
  for (const f of fixtures) {
    const hour = Number(formatKickoff(f.kickoffUtc).time24.slice(0, 2))
    const name = f.status === 'live' ? 'Live now' : hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening'
    groups.set(name, [...(groups.get(name) ?? []), f])
  }
  return [...groups]
}

export function Tonight() {
  const { subscribed, follows, timeZone } = useAppState()
  // The day lives in the address, so coming back from a game lands on the same day.
  const [params, setParams] = useSearchParams()
  const offset = Math.min(DAYS_AHEAD - 1, Math.max(0, Math.floor(Number(params.get('day'))) || 0))
  const setOffset = (day: number) => setParams(day ? { day: String(day) } : {}, { replace: true })
  const days = useChosenInView(offset)
  const [service, setService] = useState('all')
  const { games, failed, retry } = useDay(dayFromNow(offset))

  const plan = useMemo(() => (games ? evening(games, subscribed, follows) : null), [games, subscribed, follows])
  const chosen = plan?.services.some((s) => s.name === service) ? service : 'all'
  const chosenId = plan?.services.find((s) => s.name === chosen)?.id
  const yours = useMemo(() => (plan ? plan.yours.filter((f) => chosen === 'all' || serviceOf(f, subscribed).name === chosen) : []), [plan, chosen, subscribed])
  const gaps = useMemo(() => (plan ? coverageFor(plan.elsewhere, subscribed).gaps.filter((g) => g.id !== 'other-tv').slice(0, 3) : []), [plan, subscribed])

  const title = t('{day} on your apps', { day: dayWord(offset) })
  const when = whenWord(offset)
  const has = servicesHere(subscribed).length > 0
  const here = offset ? `/tonight?day=${offset}` : '/tonight'

  return (
    <div>
      <AppHeader />
      <BackLink from={{ to: '/', name: t('My Week') }} />
      <h1 className="page-title">{title}</h1>
      <p className="disclaimer">
        {t('Every game you can watch with what you already have, whoever is playing.')}
        {timeZone ? ` ${t('Kickoffs in {zone}', { zone: zoneName() })}.` : ''}
      </p>

      <div className="league-chips" role="tablist" aria-label={t('Day')} ref={days}>
        {Array.from({ length: DAYS_AHEAD }, (_, i) => (
          <button key={i} type="button" role="tab" aria-selected={offset === i} className={`league-chip${offset === i ? ' on' : ''}`} onClick={() => setOffset(i)}>
            {dayChip(i)}
          </button>
        ))}
      </div>

      {!has ? (
        <Link className="card add-apps" to="/watch">
          <span>
            <strong>{t('Tell Pitchside what you pay for')}</strong>
            <span className="option-sub">{t('Until then this page can only show the free games.')}</span>
          </span>
          <span className="add-apps-go">{t('Add my apps')} <Sign>›</Sign></span>
        </Link>
      ) : null}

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
          {plan.services.length > 1 ? (
            <div className="league-chips service-chips" role="tablist" aria-label={t('Filter by app')}>
              <button type="button" role="tab" aria-selected={chosen === 'all'} className={`league-chip${chosen === 'all' ? ' on' : ''}`} onClick={() => setService('all')}>
                {t('All')} {plan.yours.length}
              </button>
              {plan.services.map((s) => (
                <button key={s.name} type="button" role="tab" aria-selected={chosen === s.name} className={`league-chip${chosen === s.name ? ' on' : ''}`} onClick={() => setService(s.name)}>
                  {s.name} {s.games}
                </button>
              ))}
            </div>
          ) : null}

          {chosenId ? (
            <Link className="text-btn row-link" to={`/on/${chosenId}`} state={{ from: { to: here, name: title } }}>
              {t('Everything on {service} this week', { service: chosen })} <Sign>›</Sign>
            </Link>
          ) : null}

          {yours.length === 0 ? (
            <div className="card quiet-week">
              <h2>{(!has ? t('No free games {when}', { when }) : offset === 0 && plan.finished ? t('Nothing more on your apps {when}', { when }) : t('Nothing on your apps {when}', { when }))}</h2>
              <p>{plan.elsewhere.length ? t('{games} on other services, below.', { games: count(plan.elsewhere.length, 'game') }) : t('We know of no other games to watch then.')}</p>
              {offset + 1 < DAYS_AHEAD ? (
                <button type="button" className="cta secondary" onClick={() => setOffset(offset + 1)}>
                  {offset === 0 ? t('See tomorrow') : t('See {weekday}', { weekday: dayName(offset + 1) })} <Sign>›</Sign>
                </button>
              ) : null}
            </div>
          ) : (
            parts(yours).map(([name, list]) => (
              <section key={name} className="day-group">
                <div className={`date-head${name === 'Live now' ? ' live-head' : ''}`}>
                  {name === 'Live now' ? <span className="pulse-dot" aria-hidden="true" /> : null}
                  {t(name)}
                </div>
                {list.map((fixture) => (
                  <GuideRow key={fixture.id} fixture={fixture} subscribed={subscribed} from={{ to: here, name: title }} />
                ))}
              </section>
            ))
          )}

          {plan.elsewhere.length ? (
            <details className="channel-list elsewhere" open={yours.length === 0 && chosen === 'all'}>
              <summary>
                {t('On other services')} · {plan.elsewhere.length}
                {gaps.length ? <span className="channel-hint">{gaps.map((g) => t('{service} has {n}', { service: g.shortName, n: g.games })).join(', ')}</span> : null}
              </summary>
              {plan.elsewhere.map((fixture) => (
                <GuideRow key={fixture.id} fixture={fixture} subscribed={subscribed} from={{ to: here, name: title }} />
              ))}
            </details>
          ) : null}

          <GuideLinks from={{ to: here, name: title }} />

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
