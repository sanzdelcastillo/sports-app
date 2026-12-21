import { useState } from 'react'
import type { Team } from '../domain/types'
import { inkOn } from '../lib/color'
import { useAppState } from '../stores/AppState'

interface Props {
  team?: Team
  size?: 'sm' | 'md' | 'lg'
}

export function TeamCrest({ team, size = 'md' }: Props) {
  const { showCrests } = useAppState()
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [crestKey, setCrestKey] = useState(team?.id)

  if (team?.id !== crestKey) {
    setCrestKey(team?.id)
    setFailed(false)
    setLoaded(false)
  }

  const src = showCrests && !failed ? team?.badgeUrl : undefined

  return (
    <div className={`crest ${size}${!showCrests ? ' text' : ''}`} aria-hidden={!team} style={!showCrests && team ? { background: team.color, borderColor: team.color, color: inkOn(team.color) } : undefined}>
      {src ? (
        <img
          src={src}
          alt=""
          className={loaded ? 'is-loaded' : ''}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false)
            setFailed(true)
          }}
        />
      ) : null}
      {!loaded || !showCrests ? <span className="crest-fallback">{team?.shortName ?? '?'}</span> : null}
    </div>
  )
}
