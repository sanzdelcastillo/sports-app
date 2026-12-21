import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { PROVIDERS, RIGHTS_REVIEWED_ON, RIGHTS_SEASON, type Provider } from '../data/watch'
import { useAppState } from '../stores/AppState'

const reviewedLabel = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(
  new Date(`${RIGHTS_REVIEWED_ON}T12:00:00Z`),
)

export function Watch() {
  const { subscribed, toggleSubscription } = useAppState()
  const subs = PROVIDERS.filter((p) => p.kind === 'subscription')
  const bundles = PROVIDERS.filter((p) => p.kind === 'bundle')
  const free = PROVIDERS.filter((p) => p.kind === 'free')
  const linear = PROVIDERS.filter((p) => p.kind === 'linear')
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
        One package covers every channel it carries, so a game on USA Network or FS1 shows as yours. Packages change their channels now and then, so check
        yours if a game looks wrong.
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
      <h2 className="date-head">Free, no subscription needed</h2>
      <div className="stack">
        {free.map((provider) => (
          <ProviderRow key={provider.id} provider={provider} on={true} locked />
        ))}
      </div>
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
      <p className="lock-note">
        Each game shows its own channel once one is announced. Until then you see where that competition is usually shown in the U.S. in the {RIGHTS_SEASON}{' '}
        season, last checked on {reviewedLabel}.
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
