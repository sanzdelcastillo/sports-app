import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getLeague } from '../data/leagues'
import { getTeam, teamByProviderId } from '../data/teams'
import type { LeagueId } from '../domain/types'
import { leagueName, leagueShort, sideName, teamName } from '../lib/names'
import { useSpoilers } from '../lib/useSpoilers'
import { count, t, tn } from '../lib/words'
import { seasonLabel } from '../services/apiFootball'
import { fetchLeaders, type Leader, type Leaders, type LeadersOf } from '../services/leaders'
import { useAppState } from '../stores/AppState'
import { Covered } from './Covered'
import { PlayerFace } from './PlayerFace'

/** One competition's top scorers, or the players behind the goals. Covered like the table: a new goal gives a game away. */
export function LeadersView({ leagueId, of }: { leagueId: LeagueId; of: LeadersOf }) {
  const { follows, players } = useAppState()
  const spoilers = useSpoilers()
  const [shownFor, setShownFor] = useState<LeagueId | null>(null)
  const key = `${of}|${leagueId}`
  const [state, setState] = useState<{ key: string; leaders: Leaders | null; error?: boolean } | null>(null)
  const covered = spoilers.league(leagueId) && shownFor !== leagueId
  const league = getLeague(leagueId)

  useEffect(() => {
    if (covered) return
    let cancelled = false
    fetchLeaders(leagueId, of)
      .then((leaders) => {
        if (!cancelled) setState({ key, leaders })
      })
      .catch(() => {
        if (!cancelled) setState({ key, leaders: null, error: true })
      })
    return () => {
      cancelled = true
    }
  }, [key, leagueId, of, covered])

  const myClubs = useMemo(() => new Set(follows.map((id) => getTeam(id)?.providerId)), [follows])
  const myPlayers = useMemo(() => new Set(players.map((p) => p.id)), [players])

  if (covered) {
    return (
      <Covered
        title={t('This list is covered')}
        body={
          spoilers.hideScores
            ? t('Goals and assists can give results away, and you have scores hidden.')
            : t('You saved a {competition} game for later, and this list can give its result away.', { competition: leagueShort(league) })
        }
        action={t('Show the list')}
        onShow={() => setShownFor(leagueId)}
      />
    )
  }
  if (!state || state.key !== key) return <p className="disclaimer">{t('Loading the players…')}</p>
  if (state.error) return <p className="disclaimer">{t("The list didn't load. Check your connection and try again.")}</p>
  const rows = state.leaders?.rows ?? []
  if (!rows.length) return <p className="disclaimer">{t('There is no list for {competition}. Smaller competitions often have none.', { competition: leagueName(league) })}</p>

  const told = (r: Leader) => (of === 'goals' ? count(r.total, 'goal') : count(r.total, 'assist'))
  return (
    <section>
      <ol className="card leaders">
        {rows.map((r) => {
          const club = teamName(teamByProviderId(r.teamProviderId)) || sideName(r.team)
          const mine = myPlayers.has(r.playerId) || myClubs.has(r.teamProviderId)
          return (
            <li key={r.playerId}>
              <Link
                className={`leader${mine ? ' is-us' : ''}`}
                to={`/player/${r.playerId}`}
                state={{ from: { to: '/tables', name: t('Tables') } }}
                aria-label={`${r.place}. ${r.name}, ${club}: ${told(r)}, ${count(r.games, 'game')}`}
              >
                <span className="leader-place">{r.place}</span>
                <PlayerFace player={r} size="sm" />
                <span className="leader-who">
                  <strong>{r.name}</strong>
                  <span className="leader-more">
                    {club} · {count(r.games, 'game')}
                    {of === 'goals' && r.penalties ? ` · ${tn(r.penalties, '{n} penalty', '{n} penalties')}` : ''}
                  </span>
                </span>
                <span className="leader-total">{r.total}</span>
              </Link>
            </li>
          )
        })}
      </ol>
      <p className="source-note">
        {[leagueName(league), t('{season} season', { season: seasonLabel(league, state.leaders!.season) })].join(' · ')}. {t('Updated through the day.')}
      </p>
    </section>
  )
}
