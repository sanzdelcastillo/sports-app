import { BOOKS, COUNTRIES } from '../data/rights'
import { said, t } from '../lib/words'
import { useAppState } from '../stores/AppState'

/** Where the fan watches. Channels and rights are different in each country, so this decides every "where to watch". */
export function CountryChoice() {
  const { country, chooseCountry } = useAppState()
  return (
    <div className="view-toggle country-toggle" role="group" aria-label={t('Where you watch')}>
      {COUNTRIES.map((c) => (
        <button key={c} type="button" className={`view-tab${country === c ? ' on' : ''}`} aria-pressed={country === c} onClick={() => chooseCountry(c)}>
          {c === 'us' ? t('United States|button') : said(BOOKS[c].name)}
        </button>
      ))}
    </div>
  )
}
