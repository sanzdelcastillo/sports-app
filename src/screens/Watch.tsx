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
        Tick what you already pay for. Every game then shows whether it is in your apps, free, or needs something
        you don’t have. We only use this to label games — we can’t check your account.
      </p>
      <div className="date-head">Streaming apps</div>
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
      <div className="date-head">TV packages</div>
      <p className="disclaimer">
        One tick covers every channel the package carries, so a game on USA Network or FS1 shows as yours.
        Packages change their channels often — if a game looks wrong, check your package.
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
      <div className="date-head">Free — no subscription needed</div>
      <div className="stack">
        {free.map((provider) => (
          <ProviderRow key={provider.id} provider={provider} on={true} locked />
        ))}
      </div>
      <details className="channel-list">
        <summary>
          Single TV channels{tickedChannels ? ` · ${tickedChannels} ticked` : ''}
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
        Each game shows the channel or app listed for it once the broadcaster names one, usually about a week
        ahead. Before that you see the competition’s usual U.S. home for {RIGHTS_SEASON}, last checked {reviewedLabel}.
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
        <button type="button" className={`toggle${on ? ' on' : ''}`} aria-pressed={on} onClick={onToggle}>
          {on ? 'In your apps' : 'Not in your list'}
        </button>
      )}
    </article>
  )
}
