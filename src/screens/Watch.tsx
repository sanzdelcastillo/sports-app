import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BackLink } from '../components/BackLink'
import { CountryChoice } from '../components/CountryChoice'
import { GuideLinks } from '../components/GuideLinks'
import { BillIcon } from '../components/icons'
import { Sign } from '../components/Sign'
import { TonightCard } from '../components/TonightCard'
import { hasVoices, VoiceChoice } from '../components/VoiceChoice'
import { currentBook, placeName, providers, type Provider } from '../data/watch'
import { leagueShort } from '../lib/names'
import { longDay } from '../lib/time'
import { andList, labelled, orList, said, t } from '../lib/words'
import { useAppState } from '../stores/AppState'

export function Watch() {
  const { subscribed, toggleSubscription } = useAppState()
  const book = currentBook()
  const of = (kind: Provider['kind']) => providers().filter((p) => p.kind === kind)
  const subs = of('subscription')
  const bundles = of('bundle')
  const free = of('free')
  const linear = of('linear')
  const blanks = { place: placeName(), season: book.season, day: longDay(book.reviewedOn) }
  const tickedChannels = linear.filter((p) => subscribed.includes(p.id)).length

  return (
    <div>
      <AppHeader />
      <BackLink from={{ to: '/', name: t('My Week') }} />
      <h1 className="page-title">{t('My apps')}</h1>
      <p className="disclaimer">
        {t("Add what you already pay for. Every game then says whether it is in your apps, free, or needs something else. This only labels games: we can't check your accounts, and the list never leaves this phone.")}
      </p>
      <TonightCard ready />
      <Link className="card tonight-card" to="/bill" aria-label={`${t('My soccer bill')}. ${t('What each app costs, and which you could pause')}`}>
        <BillIcon width={22} height={22} aria-hidden="true" />
        <span className="tonight-words">
          <strong>{t('My soccer bill')}</strong>
          <span className="option-sub">{t('What each app costs, and which you could pause')}</span>
        </span>
        <span className="tonight-go" aria-hidden="true">
          ›
        </span>
      </Link>
      <GuideLinks from={{ to: '/watch', name: t('Apps') }} />
      <h2 className="date-head">{t('Where you watch')}</h2>
      <CountryChoice />
      {book.perGame ? null : (
        <p className="disclaimer country-note">
          {t('{country} is new here. The app knows who shows each competition, and the channel of each game in {competitions} once it is announced.', {
            country: said(book.name),
            competitions: andList(book.named.map(leagueShort)),
          })}
        </p>
      )}
      {hasVoices() ? (
        <>
          <h2 className="date-head">{t('Commentary')}</h2>
          <VoiceChoice />
          <p className="disclaimer country-note">{t('When a game comes in more than one language, this one goes first.')}</p>
        </>
      ) : null}
      <h2 className="date-head">{t('Streaming apps')}</h2>
      <div className="stack">
        {subs.map((provider) => (
          <ProviderRow
            key={provider.id}
            provider={provider}
            on={subscribed.includes(provider.id)}
            onToggle={() => toggleSubscription(provider.id)}
          />
        ))}
      </div>
      <h2 className="date-head">{t('TV packages')}</h2>
      <p className="disclaimer">
        {t('One package covers every channel it carries, so a game on {channels} shows as yours. Packages change their channels now and then, so check yours if a game looks wrong.', {
          channels: orList(book.country === 'us' ? ['USA Network', 'FS1'] : book.country === 'ca' ? ['TSN', 'Sportsnet'] : ['TUDN']),
        })}
      </p>
      <div className="stack">
        {bundles.map((provider) => (
          <ProviderRow
            key={provider.id}
            provider={provider}
            on={subscribed.includes(provider.id)}
            onToggle={() => toggleSubscription(provider.id)}
          />
        ))}
      </div>
      {free.length ? (
        <>
          <h2 className="date-head">{t('Free, no subscription needed')}</h2>
          <div className="stack">
            {free.map((provider) => (
              <ProviderRow key={provider.id} provider={provider} on={true} locked />
            ))}
          </div>
        </>
      ) : null}
      {linear.length ? (
      <details className="channel-list">
        <summary>
          {t('Single TV channels')}
          {tickedChannels ? ` · ${t('{n} added', { n: tickedChannels })}` : ''}
          <span className="channel-hint">{t('For an antenna, or a channel you get some other way')}</span>
        </summary>
        <div className="stack">
          {linear.map((provider) => (
            <ProviderRow
              key={provider.id}
              provider={provider}
              on={subscribed.includes(provider.id)}
              onToggle={() => toggleSubscription(provider.id)}
            />
          ))}
        </div>
      </details>
      ) : null}
      <p className="lock-note">
        {book.perGame ? `${t('Each game shows its own channel once one is announced.')} ` : ''}
        {book.perGame
          ? t('Until then you see where that competition is usually shown in {place} in the {season} season, last checked on {day}.', blanks)
          : t('Each game shows where that competition is usually shown in {place} in the {season} season, last checked on {day}.', blanks)}
      </p>
    </div>
  )
}

function ProviderRow({
  provider,
  on,
  onToggle,
  locked = false,
}: {
  provider: Provider
  on: boolean
  onToggle?: () => void
  locked?: boolean
}) {
  return (
    <article className="card follow-row">
      <div className="meta">
        <h3>{said(provider.name)}</h3>
        <p>{said(provider.blurb)}</p>
        <Link className="text-btn row-link" to={`/on/${provider.id}`} state={{ from: { to: '/watch', name: t('Apps') } }}>
          {t("This week's games")} <Sign>›</Sign>
        </Link>
      </div>
      {locked ? (
        <span className="badge access-free">{t('Always free')}</span>
      ) : (
        <button type="button" className={`toggle${on ? ' on' : ''}`} aria-label={on ? labelled(t('Added'), said(provider.name)) : `${t('Add')} ${said(provider.name)}`} aria-pressed={on} onClick={onToggle}>
          {on ? t('Added') : t('Add')}
        </button>
      )}
    </article>
  )
}
