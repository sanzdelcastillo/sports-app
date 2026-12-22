import { Link } from 'react-router-dom'
import { t } from '../lib/words'
import { anythingFree } from '../services/tonight'
import type { CameFrom } from './GameCard'

/** Two ways into the TV guide that do not start from the fan's own apps. */
export function GuideLinks({ from }: { from: CameFrom }) {
  return (
    <nav className="guide-links" aria-label={t('Who shows what')}>
      {anythingFree() ? (
        <Link className="card guide-link" to="/on/free" state={{ from }}>
          <strong>{t('Free this weekend')}</strong>
          <span className="option-sub">{t('Games anyone can watch')}</span>
        </Link>
      ) : null}
      <Link className="card guide-link" to="/who-shows-what" state={{ from }}>
        <strong>{t('Who shows what')}</strong>
        <span className="option-sub">{t('Every league, in three countries')}</span>
      </Link>
    </nav>
  )
}
