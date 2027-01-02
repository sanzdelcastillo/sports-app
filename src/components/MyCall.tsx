import { getTeam } from '../data/teams'
import type { Fixture } from '../domain/types'
import { t } from '../lib/words'
import { useAppState } from '../stores/AppState'

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="stepper">
      <span className="stepper-label">{label}</span>
      <div className="stepper-controls">
        <button type="button" className="stepper-btn" aria-label={t('{team}: one goal less', { team: label })} onClick={() => onChange(Math.max(0, value - 1))}>
          −
        </button>
        <span className="stepper-value">{value}</span>
        <button type="button" className="stepper-btn" aria-label={t('{team}: one goal more', { team: label })} onClick={() => onChange(Math.min(15, value + 1))}>
          +
        </button>
      </div>
    </div>
  )
}

/** The fan's own score prediction. Kept at every tap, and drawn on the card when the game is shared. */
export function MyCall({ fixture }: { fixture: Fixture }) {
  const { predictions, setPrediction } = useAppState()
  const call = predictions[fixture.id]
  const home = getTeam(fixture.homeTeamId)?.shortName ?? t('Home')
  const away = getTeam(fixture.awayTeamId)?.shortName ?? t('Away')
  if (fixture.status !== 'scheduled') {
    return call ? <p className="source-note">{t('Your call was {score}.', { score: `${home} ${call.home}–${call.away} ${away}` })}</p> : null
  }
  return (
    <div className="card call-block">
      <label className="option-row inline">
        <span>
          <strong>{t('Add my call')}</strong>
          <span className="option-sub">{t('Your score prediction, kept on this phone. It goes on the card when you share this game.')}</span>
        </span>
        <button
          type="button"
          className={`toggle${call ? ' on' : ''}`}
          aria-pressed={Boolean(call)}
          onClick={() => setPrediction(fixture.id, call ? null : { home: 0, away: 0 })}
        >
          {call ? t('On') : t('Off')}
        </button>
      </label>
      {call ? (
        <div className="steppers">
          <Stepper label={home} value={call.home} onChange={(n) => setPrediction(fixture.id, { ...call, home: n })} />
          <span className="stepper-dash">–</span>
          <Stepper label={away} value={call.away} onChange={(n) => setPrediction(fixture.id, { ...call, away: n })} />
        </div>
      ) : null}
    </div>
  )
}
