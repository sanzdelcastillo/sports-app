import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { CountryChoice } from '../components/CountryChoice'
import { SearchBox } from '../components/SearchBox'
import { ZoneChoice } from '../components/ZoneChoice'
import { currentBook, servicesHere } from '../data/watch'
import { decodeSetup, encodeSetup, type Setup } from '../lib/setupCode'
import { count } from '../lib/text'
import { readTheme, setTheme, type ThemeChoice } from '../lib/theme'
import { currentZone, longDay, relativeLabel } from '../lib/time'
import { ALERT_LEAD_MINUTES } from '../native/alerts'
import { followsMoves, lastChecked } from '../native/alertsFeed'
import { isNative } from '../native/platform'
import { useAppState } from '../stores/AppState'

/** Where "Send feedback" writes to. Until there is an address of our own the button stays away: mail must not reach a stranger. */
const FEEDBACK_EMAIL = import.meta.env.VITE_FEEDBACK_EMAIL ?? ''

/** "3 teams, 1 competition, 2 players and 4 apps": what a setup really holds. */
function whatIsIn(setup: Setup): string {
  const competitions = setup.follows.filter((id) => id.startsWith('league:')).length
  const parts = [
    count(setup.follows.length - competitions, 'team'),
    ...(competitions ? [count(competitions, 'competition')] : []),
    ...(setup.players?.length ? [count(setup.players.length, 'player')] : []),
    count(setup.subscribed.length, 'app'),
  ]
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

export function Settings() {
  const {
    follows,
    players,
    subscribed,
    country,
    timeZone,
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
  const [checked, setChecked] = useState<string | null>(null)
  useEffect(() => {
    void lastChecked().then(setChecked)
  }, [])
  const [theme, setThemeChoice] = useState<ThemeChoice>(() => readTheme())
  const [pasted, setPasted] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  async function toggleAlerts() {
    const ok = await setKickoffAlerts(!kickoffAlerts)
    if (!kickoffAlerts && !ok) setAlertNote('Notifications are off for Pitchside in your phone settings.')
    else setAlertNote(null)
  }

  const setup = useMemo<Setup>(() => ({ follows, subscribed, watchLater, hideScores, players, country, timeZone: timeZone ?? undefined }), [follows, subscribed, watchLater, hideScores, players, country, timeZone])
  const code = useMemo(() => encodeSetup(setup), [setup])

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setNote(`Copied: ${whatIsIn(setup)}. Paste it into Settings on your other phone.`)
    } catch {
      setNote('Copying did not work. Press and hold the code to select it.')
    }
  }

  function restore() {
    const found = decodeSetup(pasted)
    if (!found) {
      setNote('That code did not work. Check that all of it was copied.')
      return
    }
    applySetup(found)
    setPasted('')
    setNote(`Done. This phone now has ${whatIsIn(found)}.`)
  }

  return (
    <div>
      <AppHeader />
      <h1 className="page-title">Settings</h1>

      {isNative() ? (
        <>
          <h2 className="date-head">Alerts</h2>
          <div className="card option-row">
            <span>
              <strong>Kickoff alerts</strong>
              <span className="option-sub">
                {ALERT_LEAD_MINUTES} minutes before each of your games, with where to watch.{' '}
                {followsMoves() ? 'If a kickoff moves while the app is closed, the alert moves with it and you are told.' : 'Open the app every few days so moved kickoffs are picked up.'}
                {kickoffAlerts && checked ? <span className="checked-at"> Kickoffs last checked {relativeLabel(checked).toLowerCase()}.</span> : null}
              </span>
            </span>
            <button type="button" className={`toggle${kickoffAlerts ? ' on' : ''}`} aria-label="Kickoff alerts" aria-pressed={kickoffAlerts} onClick={() => void toggleAlerts()}>
              {kickoffAlerts ? 'On' : 'Off'}
            </button>
          </div>
          {alertNote ? <p className="source-note">{alertNote}</p> : null}
        </>
      ) : null}

      <h2 className="date-head">Viewing</h2>
      <div className="card option-row option-stack">
        <span>
          <strong>Where you watch</strong>
          <span className="option-sub">Channels are different in each country. Pick yours, then check your apps.</span>
        </span>
        <CountryChoice />
      </div>
      <div className="card option-row option-stack">
        <span>
          <strong>Time zone</strong>
          <span className="option-sub">Kickoffs follow your phone, wherever you are. Pick a place to see every game in its time instead.</span>
        </span>
        <ZoneChoice />
      </div>
      <div className="card option-row option-stack">
        <span>
          <strong>Appearance</strong>
          <span className="option-sub">Light, dark for night games, or the same as your phone.</span>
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
      <div className="card option-row">
        <span>
          <strong>Hide scores</strong>
          <span className="option-sub">Scores, tables and headlines stay covered until you ask to see them.</span>
        </span>
        <button type="button" className={`toggle${hideScores ? ' on' : ''}`} aria-label="Hide scores" aria-pressed={hideScores} onClick={toggleHideScores}>
          {hideScores ? 'On' : 'Off'}
        </button>
      </div>
      <div className="card option-row">
        <span>
          <strong>Pictures</strong>
          <span className="option-sub">Club crests, player photos and news pictures. Off shows text badges only.</span>
        </span>
        <button type="button" className={`toggle${showCrests ? ' on' : ''}`} aria-label="Pictures" aria-pressed={showCrests} onClick={toggleShowCrests}>
          {showCrests ? 'On' : 'Off'}
        </button>
      </div>

      <h2 className="date-head">Your teams and apps</h2>
      <div className="row-gap">
        <Link className="cta secondary wide" to="/clubs">
          Following ({follows.length + players.length})
        </Link>
        <Link className="cta secondary wide" to="/watch">
          Apps ({servicesHere(subscribed).length})
        </Link>
        <Link className="cta secondary wide" to="/calendar">
          Calendar
        </Link>
        <Link className="cta secondary wide" to="/conflicts">
          Overlaps
        </Link>
      </div>

      <h2 className="date-head">Move to another phone</h2>
      <p className="disclaimer">No account needed. Copy this code, open Pitchside on the other phone, and paste it there under this same heading.</p>
      <pre className="share-text setup-code" aria-label="Setup code">
        {code}
      </pre>
      <button type="button" className="cta wide" onClick={() => void copyCode()}>
        Copy my code
      </button>
      <div className="paste-row">
        <SearchBox
          type="text"
          placeholder="Paste a code here"
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          aria-label="Code from another phone"
        />
        <button type="button" className="cta secondary" disabled={!pasted.trim()} onClick={restore}>
          Restore
        </button>
      </div>
      <p className="source-note" role="status">
        {note}
      </p>

      <h2 className="date-head">Your privacy</h2>
      <div className="card about">
        <p>There is no account. Your teams, players, apps and settings are saved on this phone.</p>
        <p>
          To fetch your games, the app sends our server the teams, players and competitions you follow, never your name. The list of apps you pay for never
          leaves this phone. If you add the calendar, your calendar app asks our server for the same teams and competitions.
        </p>
        <p>
          Pictures load straight from API-Football, the BBC and Sky Sports, so those sites can see that a phone asked for one. Turn Pictures off above to stop
          that.
        </p>
      </div>

      <h2 className="date-head">About</h2>
      <div className="card about">
        <p>
          <strong>Pitchside</strong> {__APP_VERSION__}. Every game your teams play this week, in your time zone, and where to watch it in the U.S., Canada and Mexico.
        </p>
        <p>
          Schedules, scores, lineups and tables come from API-Football.{' '}
          {currentBook().perGame ? 'Channels come from each game’s own listing once there is one. Until then you see' : 'For channels you see'} where that competition is usually
          shown in {currentBook().place} in the {currentBook().season} season, last checked on {longDay(currentBook().reviewedOn)}. Channels change, so check before kickoff.
        </p>
        <p>
          Pitchside shows no video itself; its buttons open the app or channel. It is not connected with any league, club or broadcaster. Club crests and
          player pictures belong to their owners and are shown only to tell teams and players apart.
        </p>
      </div>

      {FEEDBACK_EMAIL ? (
        <>
          <h2 className="date-head">Feedback</h2>
          <a
            className="cta secondary wide"
            href={`mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(`Pitchside ${__APP_VERSION__} feedback`)}&body=${encodeURIComponent(
              `What I was doing:\n\nWhat I expected:\n\nWhat happened:\n\n(${count(follows.length, 'team')}, ${count(subscribed.length, 'app')}, ${currentZone()})`,
            )}`}
          >
            Send feedback
          </a>
        </>
      ) : null}

      <h2 className="date-head">Start over</h2>
      {confirmClear ? (
        <>
          <p className="disclaimer">This removes your teams, players, apps and saved games from this phone. It cannot be undone.</p>
          <div className="row-gap">
            <button type="button" className="cta wide" onClick={() => void clearAll()}>
              Yes, erase everything
            </button>
            <button type="button" className="cta secondary wide" onClick={() => setConfirmClear(false)}>
              Keep it
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="cta secondary wide" onClick={() => setConfirmClear(true)}>
          Erase my data on this phone
        </button>
      )}
    </div>
  )
}
