import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClubPicker } from '../components/ClubPicker'
import { CountryChoice } from '../components/CountryChoice'
import { PitchsideMark } from '../components/icons'
import { providers } from '../data/watch'
import { chooseLanguage, LANGUAGES } from '../lib/language'
import { language, said, t } from '../lib/words'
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
        {/* Each in its own language: whoever needs it cannot read the rest. */}
        <span className="welcome-languages">
          {LANGUAGES.filter((one) => one.id !== language()).map((one) => (
            <button key={one.id} type="button" className="text-btn tap" lang={one.id} onClick={() => chooseLanguage(one.id)}>
              {one.name}
            </button>
          ))}
        </span>
      </header>
      <p className="mono-label welcome-step">{t('Step {n} of 2', { n: step === 'clubs' ? 1 : 2 })}</p>

      {step === 'clubs' ? (
        <>
          <h1 className="page-title">{t('Who do you follow?')}</h1>
          <p className="disclaimer">{t('Pick any clubs, countries and competitions, as many as you like. You get every game they play, in your time zone, and where to watch it.')}</p>
          <ClubPicker />
          <div className="welcome-foot">
            <button type="button" className="cta wide" disabled={follows.length === 0} onClick={() => setStep('apps')}>
              {follows.length === 0 ? t('Pick at least one') : t('Continue ({n} picked)', { n: follows.length })}
            </button>
          </div>
        </>
      ) : (
        <>
          <h1 className="page-title">{t('Which apps do you pay for?')}</h1>
          <h2 className="date-head">{t('Where do you watch?')}</h2>
          <CountryChoice />
          <p className="disclaimer">
            {t('Tap what you already have, including any TV package. Every game then says whether it is in your apps, free, or needs something else. This never leaves your phone.')}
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
                    <span className="app-name">{said(p.name)}</span>
                    <span className="app-blurb">{said(p.blurb)}</span>
                  </span>
                  <span className={`toggle${on ? ' on' : ''}`}>{on ? t('Added') : t('Add')}</span>
                </button>
              )
            })}
          </div>
          <div className="welcome-foot">
            <button type="button" className="cta wide" onClick={done}>
              {subscribed.length === 0 ? t('Skip for now') : t('Build my week')}
            </button>
            <button type="button" className="text-btn tap welcome-back" onClick={() => setStep('clubs')}>
              {t('Back to teams')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
