import { Link } from 'react-router-dom'
import type { CameFrom } from './GameCard'

/** The way back, by the name of where it leads. */
export function BackLink({ from }: { from: CameFrom }) {
  return (
    <Link className="back" to={from.to}>
      ← {from.name}
    </Link>
  )
}
