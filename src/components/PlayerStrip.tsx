import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { currentSeasonFor, fetchPlayerSeason, totals, type PlayerSeason } from '../services/players'
import { count, decimal, t } from '../lib/words'
import { useAppState } from '../stores/AppState'
import { PlayerFace } from './PlayerFace'

/** Your players at a glance: goals and assists this season, tap for the page. */
export function PlayerStrip() {
  const { players } = useAppState()
  const [seasons, setSeasons] = useState<Record<string, PlayerSeason | null>>({})

  useEffect(() => {
    let cancelled = false
    const missing = players.filter((p) => !(p.id in seasons))
    if (!missing.length) return
    void Promise.all(missing.map((p) => currentSeasonFor(p.teamProviderId)
          .then((year) => fetchPlayerSeason(p.id, year))
          .catch(() => null))).then((results) => {
      if (cancelled) return
      setSeasons((prev) => {
        const out = { ...prev }
        missing.forEach((p, i) => (out[p.id] = results[i]))
        return out
      })
    })
    return () => {
      cancelled = true
    }
  }, [players, seasons])

  if (players.length === 0) return null
  return (
    <section aria-label={t('Your players')}>
      <div className="date-head">{t('Your players')}</div>
      <div className="club-strip" role="group" aria-label={t('Your players')}>
        {players.map((p) => {
          const season = seasons[p.id]
          const sum = season ? totals(season.rows, true) : null
          const injured = season?.player.injured
          return (
            <Link key={p.id} to={`/player/${p.id}`} className={`club-tile player-tile${injured ? ' injured' : ''}`}>
              <PlayerFace player={season?.player ?? p} size="sm" />
              <span className="club-abbr">{p.name.split(' ').slice(-1)[0]}</span>
              {sum ? (
                <span className="club-when player-numbers">
                  <span aria-label={`${count(sum.goals, 'goal')}, ${count(sum.assists, 'assist')}`}>
                    {sum.goals}
                    {t('G')} · {sum.assists}
                    {t('A')}
                  </span>
                  {sum.rating ? <span className="player-rating">{t('{rating} avg', { rating: decimal(sum.rating, 2) })}</span> : null}
                </span>
              ) : (
                <span className="club-when">{season === null ? t('No numbers yet') : '…'}</span>
              )}
              {injured ? <span className="player-injured-dot" aria-label={t('Injured')} /> : null}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
