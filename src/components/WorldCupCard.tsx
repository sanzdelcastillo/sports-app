import { Link } from 'react-router-dom'
import { t } from '../lib/words'
import type { CameFrom } from './GameCard'
import { TableIcon } from './icons'

/** The way to the Women's World Cup. */
export function WorldCupCard({ from }: { from: CameFrom }) {
  const title = t("Women's World Cup 2027")
  const line = t('Groups, bracket and every kickoff in your time')
  return (
    <Link className="card tonight-card" to="/world-cup" state={{ from }} aria-label={`${title}. ${line}`}>
      <TableIcon width={22} height={22} aria-hidden="true" />
      <span className="tonight-words">
        <strong>{title}</strong>
        <span className="option-sub">{line}</span>
      </span>
      <span className="tonight-go" aria-hidden="true">
        ›
      </span>
    </Link>
  )
}
