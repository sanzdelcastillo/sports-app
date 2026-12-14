import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { RIGHTS_REVIEWED_ON, RIGHTS_SEASON } from '../data/watch'
import { decodeSetup, encodeSetup } from '../lib/setupCode'
import { readTheme, setTheme, type ThemeChoice } from '../lib/theme'
import { DEFAULT_TIME_ZONE } from '../lib/time'
import { ALERT_LEAD_MINUTES } from '../native/alerts'
import { isNative } from '../native/platform'
import { useAppState } from '../stores/AppState'

const APP_VERSION = '1.3.0'
/** Where tester feedback goes. Change to your address before sharing the app. */
const FEEDBACK_EMAIL = 'feedback@pitchside.app'

export function Settings() {
  const {
    follows,
    subscribed,
    watchLater,
    hideScores,
    toggleHideScores,
    showCrests,
    toggleShowCrests,
    applySetup,
    clearAll,
    kickoffAlerts,
    setKickoffAlerts,
  } = useAppState()
  const [alertNote, setAlertNote] = useState<string | null>(null)
  const [theme, setThemeChoice] = useState<ThemeChoice>(() => readTheme())

  async function toggleAlerts() {
    const ok = await setKickoffAlerts(!kickoffAlerts)
    if (!kickoffAlerts && !ok) setAlertNote('Notifications are off for Pitchside in your phone settings.')
    else setAlertNote(null)
  }
  const [pasted, setPasted] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const code = useMemo(
    () => encodeSetup({ follows, subscribed, watchLater, hideScores }),
    [follows, subscribed, watchLater, hideScores],
  )

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setNote('Copied. Paste it into Settings on your other phone.')
    } catch {
      setNote('Copy failed — long-press the code to select it.')
    }
  }

  function restore() {
    const setup = decodeSetup(pasted)
    if (!setup) {
      setNote('That code did not work. Check it was copied completely.')
      return
    }
    applySetup(setup)
    setPasted('')
    setNote(`Restored ${setup.follows.length} clubs and ${setup.subscribed.length} apps.`)
  }

  return (
    <div>
      <AppHeader />
      <h1 className="page-title">Settings</h1>

      {isNative() ? (
        <>
          <div className="date-head">Alerts</div>
          <label className="card option-row">
            <span>
              <strong>Kickoff alerts</strong>
              <span className="option-sub">A notification {ALERT_LEAD_MINUTES} minutes before each of your clubs' games, with where to watch.</span>
            </span>
            <button type="button" className={`toggle${kickoffAlerts ? ' on' : ''}`} aria-pressed={kickoffAlerts} onClick={() => void toggleAlerts()}>
              {kickoffAlerts ? 'On' : 'Off'}
            </button>
          </label>
          {alertNote ? <p className="source-note">{alertNote}</p> : null}
        </>
      ) : null}

      <div className="date-head">Viewing</div>
      <div className="card option-row option-stack">
        <span>
          <strong>Appearance</strong>
          <span className="option-sub">Light paper, dark for night games, or follow your phone's setting.</span>
        </span>
        <div className="view-toggle theme-toggle" role="group" aria-label="Appearance">
          {(
            [
              ['system', 'Match phone'],
              ['light', 'Light'],
              ['dark', 'Dark'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`view-tab${theme === value ? ' on' : ''}`}
              aria-pressed={theme === value}
              onClick={() => {
                setTheme(value)
                setThemeChoice(value)
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <label className="card option-row">
        <span>
          <strong>Hide scores</strong>
          <span className="option-sub">Live and finished games show no score until you reveal them.</span>
        </span>
        <button type="button" className={`toggle${hideScores ? ' on' : ''}`} aria-pressed={hideScores} onClick={toggleHideScores}>
          {hideScores ? 'On' : 'Off'}
        </button>
      </label>
      <label className="card option-row">
        <span>
          <strong>Club crests and player photos</strong>
          <span className="option-sub">Off shows text badges only, and news without pictures.</span>
        </span>
        <button type="button" className={`toggle${showCrests ? ' on' : ''}`} aria-pressed={showCrests} onClick={toggleShowCrests}>
          {showCrests ? 'On' : 'Off'}
        </button>
      </label>
      <p className="source-note">
        Times are shown in your phone's time zone ({DEFAULT_TIME_ZONE}). Where-to-watch covers U.S. services for the{' '}
        {RIGHTS_SEASON} season, reviewed {RIGHTS_REVIEWED_ON}.
      </p>

      <div className="date-head">Your clubs and apps</div>
      <div className="row-gap">
        <Link className="cta secondary wide" to="/clubs">
          Edit clubs ({follows.length})
        </Link>
        <Link className="cta secondary wide" to="/watch">
          Edit apps ({subscribed.length})
        </Link>
        <Link className="cta secondary wide" to="/conflicts">
          Overlapping games this week
        </Link>
      </div>

      <div className="date-head">Move my setup to another phone</div>
      <p className="disclaimer">
        No account needed. Copy this code, open Pitchside on the other phone, and paste it below there.
      </p>
      <pre className="share-text setup-code" aria-label="Setup code">
        {code}
      </pre>
      <button type="button" className="cta wide" onClick={() => void copyCode()}>
        Copy setup code
      </button>
      <div className="paste-row">
        <input
          className="search"
          type="text"
          placeholder="Paste a code from another phone"
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          aria-label="Setup code to restore"
        />
        <button type="button" className="cta secondary" disabled={!pasted.trim()} onClick={restore}>
          Restore
        </button>
      </div>
      {note ? <p className="source-note">{note}</p> : null}

      <div className="date-head">About</div>
      <div className="card about">
        <p>
          <strong>Pitchside</strong> {APP_VERSION}. The week's games for the clubs you follow, in your time zone,
          with where to watch in the U.S.
        </p>
        <p>
          Everything you set up stays on this phone. There is no account and nothing is sent to us. Fixtures, live scores, lineups, events,
          statistics and tables come from API-Football. Where to watch comes from the U.S. listing for each game
          once the broadcaster publishes it, and before that from a map of each competition's usual home that is
          kept by hand. Listings and TV packages change — confirm on the provider before kickoff.
        </p>
        <p>
          Pitchside never streams or embeds video; buttons open the provider. Not affiliated with any league, club or
          broadcaster. Club crests and player images belong to their owners.
        </p>
      </div>

      <div className="date-head">Feedback</div>
      <a
        className="cta secondary wide"
        href={`mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(`Pitchside ${APP_VERSION} feedback`)}&body=${encodeURIComponent(
          `What I was doing:\n\nWhat I expected:\n\nWhat happened:\n\n— ${follows.length} clubs, ${subscribed.length} apps, ${DEFAULT_TIME_ZONE}`,
        )}`}
      >
        Send feedback
      </a>

      <div className="date-head">Reset</div>
      {confirmClear ? (
        <div className="row-gap">
          <button type="button" className="cta wide" onClick={clearAll}>
            Yes, erase everything
          </button>
          <button type="button" className="cta secondary wide" onClick={() => setConfirmClear(false)}>
            Keep it
          </button>
        </div>
      ) : (
        <button type="button" className="cta secondary wide" onClick={() => setConfirmClear(true)}>
          Erase my data on this phone
        </button>
      )}
    </div>
  )
}
