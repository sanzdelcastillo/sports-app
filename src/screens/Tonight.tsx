import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { GameCardSkeleton, GuideRow } from '../components/GameCard'
import { coverageFor, currentBook, servicesHere } from '../data/watch'
import type { Fixture } from '../domain/types'
import { count } from '../lib/text'
import { formatKickoff } from '../lib/time'
import { useDay } from '../lib/useDay'
import { dayChip, dayFromNow, dayWord, evening, serviceOf } from '../services/tonight'
import { useAppState } from '../stores/AppState'

const DAYS_AHEAD = 7

/** Live games, then the day in three parts, so a full Saturday can be read at a glance. */
function parts(fixtures: Fixture[]): [string, Fixture[]][] {
  const groups = new Map<string, Fixture[]>()
  for (const f of fixtures) {
    const hour = Number(formatKickoff(f.kickoffUtc).time24.slice(0, 2))
    const name = f.status === 'live' ? 'Live now' : hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening'
    groups.set(name, [...(groups.get(name) ?? []), f])
  }
  return [...groups]
}

export function Tonight() {
  const { subscribed, follows } = useAppState()
  // The day lives in the address, so coming back from a game lands on the same day.
  const [params, setParams] = useSearchParams()
  const offset = Math.min(DAYS_AHEAD - 1, Math.max(0, Math.floor(Number(params.get('day'))) || 0))
  const setOffset = (day: number) => setParams(day ? { day: String(day) } : {}, { replace: true })
  const days = useRef<HTMLDivElement>(null)
  useEffect(() => {
    days.current?.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [offset])
  const [service, setService] = useState('all')
  const { games, failed, retry } = useDay(dayFromNow(offset))

  const plan = useMemo(() => (games ? evening(games, subscribed, follows) : null), [games, subscribed, follows])
  const chosen = plan?.services.some((s) => s.name === service) ? service : 'all'
  const yours = useMemo(() => (plan ? plan.yours.filter((f) => chosen === 'all' || serviceOf(f, subscribed).name === chosen) : []), [plan, chosen, subscribed])
  const gaps = useMemo(() => (plan ? coverageFor(plan.elsewhere, subscribed).gaps.filter((g) => g.id !== 'other-tv').slice(0, 3) : []), [plan, subscribed])

  const word = dayWord(offset)
  const has = servicesHere(subscribed).length > 0
  const here = offset ? `/tonight?day=${offset}` : '/tonight'

  return (
    <div>
      <AppHeader />
      <Link className="back" to="/">
        ← My Week
      </Link>
      <h1 className="page-title">{word} on your apps</h1>
      <p className="disclaimer">Every game you can watch with what you already have, whoever is playing.</p>

      <div className="league-chips" role="tablist" aria-label="Day" ref={days}>
        {Array.from({ length: DAYS_AHEAD }, (_, i) => (
          <button key={i} type="button" role="tab" aria-selected={offset === i} className={`league-chip${offset === i ? ' on' : ''}`} onClick={() => setOffset(i)}>
            {dayChip(i)}
          </button>
        ))}
      </div>

      {!has ? (
        <Link className="card add-apps" to="/watch">
          <span>
            <strong>Tell Pitchside what you pay for</strong>
            <span className="option-sub">Until then this page can only show the free games.</span>
          </span>
          <span className="add-apps-go">Add my apps ›</span>
        </Link>
      ) : null}

      {failed ? (
        <div className="card empty">
          <h2>These games didn’t load</h2>
          <p>Check your connection and try again.</p>
          <button type="button" className="cta" onClick={retry}>
            Try again
          </button>
        </div>
      ) : !plan ? (
        <div className="stack" aria-busy="true" aria-label="Loading the day’s games">
          <GameCardSkeleton />
          <GameCardSkeleton />
          <GameCardSkeleton />
        </div>
      ) : (
        <>
          {plan.services.length > 1 ? (
            <div className="league-chips service-chips" role="tablist" aria-label="Filter by app">
              <button type="button" role="tab" aria-selected={chosen === 'all'} className={`league-chip${chosen === 'all' ? ' on' : ''}`} onClick={() => setService('all')}>
                All {plan.yours.length}
              </button>
              {plan.services.map((s) => (
                <button key={s.name} type="button" role="tab" aria-selected={chosen === s.name} className={`league-chip${chosen === s.name ? ' on' : ''}`} onClick={() => setService(s.name)}>
                  {s.name} {s.games}
                </button>
              ))}
            </div>
          ) : null}

          {yours.length === 0 ? (
            <div className="card quiet-week">
              <h2>
                {!has ? 'No free games' : `Nothing ${offset === 0 && plan.finished ? 'more ' : ''}on your apps`} {offset < 2 ? word.toLowerCase() : `on ${word}`}
              </h2>
              <p>{plan.elsewhere.length ? `${count(plan.elsewhere.length, 'game')} on other services, below.` : 'We know of no other games to watch then.'}</p>
              {offset + 1 < DAYS_AHEAD ? (
                <button type="button" className="cta secondary" onClick={() => setOffset(offset + 1)}>
                  See {dayWord(offset + 1).replace('Tomorrow', 'tomorrow')} ›
                </button>
              ) : null}
            </div>
          ) : (
            parts(yours).map(([name, list]) => (
              <section key={name} className="day-group">
                <div className={`date-head${name === 'Live now' ? ' live-head' : ''}`}>
                  {name === 'Live now' ? <span className="pulse-dot" aria-hidden="true" /> : null}
                  {name}
                </div>
                {list.map((fixture) => (
                  <GuideRow key={fixture.id} fixture={fixture} subscribed={subscribed} from={{ to: here, name: `${word} on your apps` }} />
                ))}
              </section>
            ))
          )}

          {plan.elsewhere.length ? (
            <details className="channel-list elsewhere" open={yours.length === 0 && chosen === 'all'}>
              <summary>
                On other services · {plan.elsewhere.length}
                {gaps.length ? <span className="channel-hint">{gaps.map((g) => `${g.shortName} has ${g.games}`).join(', ')}</span> : null}
              </summary>
              {plan.elsewhere.map((fixture) => (
                <GuideRow key={fixture.id} fixture={fixture} subscribed={subscribed} from={{ to: here, name: `${word} on your apps` }} />
              ))}
            </details>
          ) : null}

          <p className="lock-note">
            {currentBook().perGame
              ? 'Channels come from each game’s own listing, or from the competition’s usual home when there is none yet. They can change, so check before kickoff.'
              : `Shown by who has each competition in ${currentBook().place}. Channels can change, so check before kickoff.`}
          </p>
        </>
      )}
    </div>
  )
}
