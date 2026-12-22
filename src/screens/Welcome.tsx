import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClubPicker } from '../components/ClubPicker'
import { CountryChoice } from '../components/CountryChoice'
import { PitchsideMark } from '../components/icons'
import { providers } from '../data/watch'
import { useAppState } from '../stores/AppState'

type Step = 'clubs' | 'apps'

export function Welcome() {
  const { follows, subscribed, toggleSubscription, finishOnboarding } = useAppState()
  const [step, setStep] = useState<Step>('clubs')
  const navigate = useNavigate()

  // Each step starts at its own top, however far down the last one was scrolled.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [step])

  const subs = providers().filter((p) => p.kind === 'subscription')
  const bundles = providers().filter((p) => p.kind === 'bundle')

  function done() {
    finishOnboarding()
    navigate('/', { replace: true })
  }

  return (
    <div className="welcome">
      <header className="masthead">
        <span className="wordmark" aria-label="Pitchside">
          <PitchsideMark size={30} />
          <span className="wm-watch">Pitch</span>
          <span className="wm-plan">side</span>
        </span>
        <span className="masthead-sub mono-label">Step {step === 'clubs' ? 1 : 2} of 2</span>
      </header>

      {step === 'clubs' ? (
        <>
          <h1 className="page-title">Who do you follow?</h1>
          <p className="disclaimer">
            Pick any clubs, countries and competitions, as many as you like. You get every game they play, in your time zone, and where to watch it.
          </p>
          <ClubPicker />
          <div className="welcome-foot">
            <button type="button" className="cta wide" disabled={follows.length === 0} onClick={() => setStep('apps')}>
              {follows.length === 0 ? 'Pick at least one' : `Continue (${follows.length} picked)`}
            </button>
          </div>
        </>
      ) : (
        <>
          <h1 className="page-title">Which apps do you pay for?</h1>
          <h2 className="date-head">Where do you watch?</h2>
          <CountryChoice />
          <p className="disclaimer">
            Tap what you already have, including any TV package. Every game then says whether it is in your apps, free, or needs something else. This never
            leaves your phone.
          </p>
          <div className="stack">
            {[...subs, ...bundles].map((p, i) => {
              const on = subscribed.includes(p.id)
              return (
                <button
                  key={p.id}
                  type="button"
                  data-first-bundle={i === subs.length ? 'true' : undefined}
                  className={`card app-row${on ? ' on' : ''}`}
                  aria-pressed={on}
                  onClick={() => toggleSubscription(p.id)}
                >
                  <span className="meta">
                    <span className="app-name">{p.name}</span>
                    <span className="app-blurb">{p.blurb}</span>
                  </span>
                  <span className={`toggle${on ? ' on' : ''}`}>{on ? 'Added' : 'Add'}</span>
                </button>
              )
            })}
          </div>
          <div className="welcome-foot">
            <button type="button" className="cta wide" onClick={done}>
              {subscribed.length === 0 ? 'Skip for now' : 'Build my week'}
            </button>
            <button type="button" className="text-btn tap welcome-back" onClick={() => setStep('clubs')}>
              Back to teams
            </button>
          </div>
        </>
      )}
    </div>
  )
}
