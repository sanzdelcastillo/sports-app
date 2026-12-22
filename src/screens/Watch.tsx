import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { CountryChoice } from '../components/CountryChoice'
import { TonightCard } from '../components/TonightCard'
import { currentBook, providers, type Provider } from '../data/watch'
import { longDay } from '../lib/time'
import { useAppState } from '../stores/AppState'

export function Watch() {
  const { subscribed, toggleSubscription } = useAppState()
  const book = currentBook()
  const of = (kind: Provider['kind']) => providers().filter((p) => p.kind === kind)
  const subs = of('subscription')
  const bundles = of('bundle')
  const free = of('free')
  const linear = of('linear')
  const tickedChannels = linear.filter((p) => subscribed.includes(p.id)).length

  return (
    <div>
      <AppHeader />
      <Link className="back" to="/">
        ← My Week
      </Link>
      <h1 className="page-title">My apps</h1>
      <p className="disclaimer">
        Add what you already pay for. Every game then says whether it is in your apps, free, or needs something else. This only labels games: we can’t check
        your accounts, and the list never leaves this phone.
      </p>
      <TonightCard ready />
      <h2 className="date-head">Where you watch</h2>
      <CountryChoice />
      {book.perGame ? null : (
        <p className="disclaimer country-note">
          {book.name} is new here. The app knows who shows each competition, not yet the channel of every single game.
        </p>
      )}
      <h2 className="date-head">Streaming apps</h2>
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
      <h2 className="date-head">TV packages</h2>
      <p className="disclaimer">
        One package covers every channel it carries, so a game on {book.country === 'us' ? 'USA Network or FS1' : book.country === 'ca' ? 'TSN or Sportsnet' : 'TUDN'} shows as
        yours. Packages change their channels now and then, so check yours if a game looks wrong.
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
          <h2 className="date-head">Free, no subscription needed</h2>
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
          Single TV channels{tickedChannels ? ` · ${tickedChannels} added` : ''}
          <span className="channel-hint">For an antenna, or a channel you get some other way</span>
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
        {book.perGame ? 'Each game shows its own channel once one is announced. Until then you see' : 'Each game shows'} where that competition is usually shown in {book.place} in
        the {book.season} season, last checked on {longDay(book.reviewedOn)}.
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
        <h3>{provider.name}</h3>
        <p>{provider.blurb}</p>
      </div>
      {locked ? (
        <span className="badge access-free">Always free</span>
      ) : (
        <button type="button" className={`toggle${on ? ' on' : ''}`} aria-label={provider.name} aria-pressed={on} onClick={onToggle}>
          {on ? 'Added' : 'Add'}
        </button>
      )}
    </article>
  )
}
