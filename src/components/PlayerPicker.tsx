import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTeam } from '../data/teams'
import type { Team } from '../domain/types'
import { shows } from '../lib/edition'
import { countryLabel, positionName, sideName, teamName } from '../lib/names'
import { t } from '../lib/words'
import { fetchSquad, MAX_PLAYERS, searchPlayers, type FollowedPlayer } from '../services/players'
import { useAppState } from '../stores/AppState'
import { PlayerFace } from './PlayerFace'
import { SearchBox } from './SearchBox'
import { Sign } from './Sign'

const POSITION_ORDER: Record<string, number> = { Goalkeeper: 0, Defender: 1, Midfielder: 2, Attacker: 3 }

function FollowButton({ player }: { player: FollowedPlayer }) {
  const { isPlayerFollowed, followPlayer, unfollowPlayer, players } = useAppState()
  const on = isPlayerFollowed(player.id)
  const full = !on && players.length >= MAX_PLAYERS
  return (
    <button
      type="button"
      className={`toggle${on ? ' on' : ''}`}
      aria-pressed={on}
      disabled={full}
      onClick={() => (on ? unfollowPlayer(player.id) : followPlayer(player))}
    >
      {on ? t('Following|state') : full ? t('Full') : t('Follow')}
    </button>
  )
}

function PlayerRow({ player, showTeam = true }: { player: FollowedPlayer; showTeam?: boolean }) {
  const navigate = useNavigate()
  return (
    <div
      className="card player-row tappable"
      role="link"
      tabIndex={0}
      onClick={() => navigate(`/player/${player.id}`)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') navigate(`/player/${player.id}`)
      }}
    >
      <PlayerFace player={player} size="md" />
      <span className="player-meta">
        <span className="player-name">{player.name}</span>
        <span className="player-sub">
          {[positionName(player.position), player.number ? `#${player.number}` : null, showTeam && player.teamName ? sideName(player.teamName) : null, player.nationality ? countryLabel(player.nationality) : null].filter(Boolean).join(' · ')}
        </span>
      </span>
      <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        <FollowButton player={player} />
      </span>
    </div>
  )
}

/** Favorite players: search anyone, or pick from the squads of the clubs you follow. */
export function PlayerPicker() {
  const { follows, players } = useAppState()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<{ q: string; players: FollowedPlayer[] } | null>(null)
  const [searching, setSearching] = useState(false)
  const [openClub, setOpenClub] = useState<string | null>(null)
  const [squads, setSquads] = useState<Record<string, FollowedPlayer[]>>({})

  const clubs = useMemo(() => follows.map((id) => getTeam(id)).filter((team): team is Team => Boolean(team && team.providerId)), [follows])
  const q = query.trim()

  useEffect(() => {
    if (q.length < 4) {
      setResults(null)
      return
    }
    let cancelled = false
    setSearching(true)
    const timer = window.setTimeout(() => {
      searchPlayers(q)
        .then((list) => {
          if (!cancelled) setResults({ q, players: list })
        })
        .catch(() => {
          if (!cancelled) setResults({ q, players: [] })
        })
        .finally(() => {
          if (!cancelled) setSearching(false)
        })
    }, 350)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [q])

  useEffect(() => {
    if (!openClub || squads[openClub]) return
    let cancelled = false
    fetchSquad(openClub)
      .then((list) => {
        if (!cancelled) setSquads((prev) => ({ ...prev, [openClub]: list }))
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [openClub, squads])

  return (
    <div className="player-picker">
      <p className="disclaimer">
        {shows.news
          ? t("Up to {max} players. You'll get their season numbers, injury news and headlines. {n}/{max} so far.", { max: MAX_PLAYERS, n: players.length })
          : t("Up to {max} players. You'll get their season numbers and injury news. {n}/{max} so far.", { max: MAX_PLAYERS, n: players.length })}
      </p>
      {players.length >= MAX_PLAYERS ? <p className="source-note">{t('That is the most Pitchside holds. Take one off the list to add another.')}</p> : null}

      {players.length > 0 ? (
        <>
          <div className="date-head">{t('Your players')}</div>
          <div className="stack">
            {players.map((p) => (
              <PlayerRow key={p.id} player={p} />
            ))}
          </div>
        </>
      ) : null}

      <SearchBox
        placeholder={t('Search a player (4+ letters)')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label={t('Search players')}
      />
      {q.length >= 4 ? (
        <div className="stack">
          {searching && !results ? <p className="disclaimer">{t('Searching…')}</p> : null}
          {results?.q === q && results.players.length === 0 && !searching ? <p className="disclaimer">{t('No player found. Try the full name.')}</p> : null}
          {results?.q === q ? results.players.map((p) => <PlayerRow key={p.id} player={p} />) : null}
        </div>
      ) : null}

      {q.length < 4 && clubs.length > 0 ? (
        <>
          <div className="date-head">{t('From your clubs')}</div>
          <div className="stack">
            {clubs.map((club) => {
              const open = openClub === club.providerId
              const squad = squads[club.providerId] ?? []
              return (
                <div key={club.id} className="squad-block">
                  <button type="button" className="card squad-head" aria-expanded={open} onClick={() => setOpenClub(open ? null : club.providerId)}>
                    <span className="club-name">{teamName(club)}</span>
                    <span className="mono-label">{open ? t('Hide') : t('Squad')} {open ? null : <Sign>›</Sign>}</span>
                  </button>
                  {open ? (
                    <div className="stack squad-list">
                      {squad.length === 0 ? <p className="disclaimer">{t('Loading squad…')}</p> : null}
                      {[...squad]
                        .sort((a, b) => (POSITION_ORDER[a.position ?? ''] ?? 9) - (POSITION_ORDER[b.position ?? ''] ?? 9) || (a.number ?? 99) - (b.number ?? 99))
                        .map((p) => (
                          <PlayerRow key={p.id} player={{ ...p, teamName: club.name, teamProviderId: club.providerId }} showTeam={false} />
                        ))}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        </>
      ) : null}
    </div>
  )
}
