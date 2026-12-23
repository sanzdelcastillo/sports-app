import { Fragment, useMemo, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BackLink } from '../components/BackLink'
import type { CameFrom } from '../components/GameCard'
import { CheckIcon } from '../components/icons'
import { SearchBox } from '../components/SearchBox'
import { Sign } from '../components/Sign'
import { BOOKS, COUNTRIES, type Country } from '../data/rights'
import { GUIDE, guideRows, type GuideRow, type Shown } from '../data/rights/guide'
import { isMine, tongueFor, tongueOf } from '../data/watch'
import type { DestinationId, LeagueId } from '../domain/types'
import { leagueName, leagueShort } from '../lib/names'
import { foldText } from '../lib/text'
import { longDay } from '../lib/time'
import { andList, listParts, orList, said, t } from '../lib/words'
import { useAppState } from '../stores/AppState'

/** Who shows each competition, in the three countries the app knows. The answer to "where is the Champions League on?" */
export function WhoShows() {
  const { country, subscribed } = useAppState()
  const state = useLocation().state as { from?: CameFrom } | null
  const [place, setPlace] = useState<Country>(country)
  const [query, setQuery] = useState('')
  const book = BOOKS[place]
  const home = place === country
  const title = t('Who shows what')

  const names = useMemo(() => new Map(book.providers.map((p) => [p.id, p])), [book])
  const outlet = (id: DestinationId, league?: LeagueId): string => {
    const p = names.get(id)
    return p ? said(p.shortName) + tongueOf(tongueFor(p, league)) : ''
  }

  /** Outlets by name. In the fan's own country each opens what it shows this week, and those they have carry a tick. */
  const outlets = (ids: DestinationId[], join: (names: string[]) => string, league?: LeagueId): ReactNode => {
    const shown = ids.filter((id) => names.has(id))
    return listParts(shown.map((id) => outlet(id, league)), join).map((part, i) => {
      if (typeof part === 'string') return <Fragment key={i}>{part}</Fragment>
      const id = shown[part]
      const free =
        names.get(id)!.kind === 'free' ? (
          <>
            {' '}
            <span className="shows-free">{t('free')}</span>
          </>
        ) : null
      if (!home) {
        return (
          <Fragment key={i}>
            {outlet(id, league)}
            {free}
          </Fragment>
        )
      }
      return (
        <Link key={i} className="shows-outlet" to={`/on/${id}`} state={{ from: { to: '/who-shows-what', name: title } }}>
          {isMine(id, subscribed) ? <CheckIcon width={13} height={13} role="img" aria-label={t('In your apps')} /> : null}
          {outlet(id, league)}
          {free}
        </Link>
      )
    })
  }

  const line = (s: Shown, key: number, league?: LeagueId) => (
    <div key={key} className="shows-line">
      {s.clubs ? <span className="shows-who">{s.clubs.length ? t('{clubs} at home', { clubs: andList(s.clubs) }) : t('Every other club at home')}</span> : null}
      {s.varies ? <span className="shows-main">{t('Depends on the game. Each one names its channel.')}</span> : null}
      {s.all.length ? <span className="shows-main">{outlets(s.all, andList, league)}</span> : null}
      {s.either.length ? (
        <span className="shows-main">
          {outlets(s.either, orList, league)} <span className="shows-note">{t('game by game')}</span>
        </span>
      ) : null}
      {s.some.length ? (
        <span className="shows-some">
          {t('Some games:')} {outlets(s.some, andList, league)}
        </span>
      ) : null}
    </div>
  )

  const q = foldText(query).trim()
  const nameOf = (row: GuideRow) => (row.league ? leagueName(row.league) : said(row.lines[0].label ?? ''))
  /** Found by the competition, by a club that sells its own games, or by the service. */
  const matches = (row: GuideRow) =>
    !q ||
    foldText(
      [nameOf(row), row.league ? leagueShort(row.league) : '', ...row.lines.flatMap((s) => [...(s.clubs ?? []), ...[...s.all, ...s.either, ...s.some].map((id) => outlet(id, row.league))])].join(' '),
    ).includes(q)
  const groups = GUIDE.map((group) => ({ name: group.group, rows: guideRows(book, group).filter(matches) })).filter((group) => group.rows.length)

  return (
    <div>
      <AppHeader />
      <BackLink from={state?.from ?? { to: '/watch', name: t('Apps') }} />
      <h1 className="page-title">{title}</h1>
      <p className="disclaimer">{home ? t('Where each competition is shown this season. Tap a service to see its games this week.') : t('Where each competition is shown this season.')}</p>

      <div className="view-toggle country-toggle" role="group" aria-label={t('Where you watch')}>
        {COUNTRIES.map((c) => (
          <button key={c} type="button" className={`view-tab${place === c ? ' on' : ''}`} aria-pressed={place === c} onClick={() => setPlace(c)}>
            {c === 'us' ? t('United States|button') : said(BOOKS[c].name)}
          </button>
        ))}
      </div>
      <SearchBox placeholder={t('Search a competition or an app')} value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t('Search a competition or an app')} />

      {groups.map((group) => (
        <section key={group.name}>
          <h2 className="date-head">{t(group.name)}</h2>
          <div className="card shows-list">
            {group.rows.map((row) => (
              <div key={row.league ?? row.lines[0].label} className="shows-row">
                <h3>{nameOf(row)}</h3>
                {row.lines.map((s, i) => line(s, i, row.league))}
              </div>
            ))}
          </div>
        </section>
      ))}
      {groups.length ? null : <p className="disclaimer">{t('Nothing here matches “{words}”.', { words: query.trim() })}</p>}

      <p className="lock-note">
        {t('Last checked on {day}. Rights change hands, and a competition nobody could be named for is left out.', { day: longDay(book.reviewedOn) })}
      </p>
      <Link className="text-btn row-link" to="/sources" state={{ from: { to: '/who-shows-what', name: title } }}>
        {t('Where our data comes from')} <Sign>›</Sign>
      </Link>
    </div>
  )
}
