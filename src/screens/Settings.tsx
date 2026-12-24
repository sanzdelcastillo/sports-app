import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { CountryChoice } from '../components/CountryChoice'
import { GoalSwitches } from '../components/GoalSwitches'
import { SearchBox } from '../components/SearchBox'
import { Sign } from '../components/Sign'
import { hasVoices, VoiceChoice } from '../components/VoiceChoice'
import { ZoneChoice } from '../components/ZoneChoice'
import { currentBook, placeName, servicesHere } from '../data/watch'
import { shows } from '../lib/edition'
import { chooseLanguage, LANGUAGES, readLanguage, type LanguageChoice } from '../lib/language'
import { decodeSetup, encodeSetup, type Setup } from '../lib/setupCode'
import { readTheme, setTheme, type ThemeChoice } from '../lib/theme'
import { agoLabel, currentZone, longDay } from '../lib/time'
import { andList, count, t, type Phrase } from '../lib/words'
import { ALERT_LEAD_MINUTES } from '../native/alerts'
import { followsMoves, lastChecked } from '../native/alertsFeed'
import { isNative, platform } from '../native/platform'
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
  return andList(parts)
}

export function Settings() {
  const {
    follows,
    players,
    subscribed,
    country,
    timeZone,
    voice,
    watchLater,
    hideScores,
    toggleHideScores,
    showCrests,
    toggleShowCrests,
    applySetup,
    clearAll,
    kickoffAlerts,
    setKickoffAlerts,
    eveningNotes,
    setEveningNotes,
  } = useAppState()
  const [alertNote, setAlertNote] = useState<string | null>(null)
  const [checked, setChecked] = useState<string | null>(null)
  useEffect(() => {
    void lastChecked().then(setChecked)
  }, [])
  const [theme, setThemeChoice] = useState<ThemeChoice>(() => readTheme())
  const [tongue, setTongue] = useState<LanguageChoice>(() => readLanguage())
  const [pasted, setPasted] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  async function toggleAlerts(on: boolean, set: (on: boolean) => Promise<boolean>) {
    const ok = await set(!on)
    setAlertNote(!on && !ok ? t('Notifications are off for Pitchside in your phone settings.') : null)
  }

  const blanks = { place: placeName(), season: currentBook().season, day: longDay(currentBook().reviewedOn) }
  const setup = useMemo<Setup>(() => ({ follows, subscribed, watchLater, hideScores, players, country, timeZone: timeZone ?? undefined, voice: voice ?? undefined }), [follows, subscribed, watchLater, hideScores, players, country, timeZone, voice])
  const code = useMemo(() => encodeSetup(setup), [setup])

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setNote(t('Copied: {things}. Paste it into Settings on your other phone.', { things: whatIsIn(setup) }))
    } catch {
      setNote(t('Copying did not work. Press and hold the code to select it.'))
    }
  }

  function restore() {
    const found = decodeSetup(pasted)
    if (!found) {
      setNote(t('That code did not work. Check that all of it was copied.'))
      return
    }
    applySetup(found)
    setPasted('')
    setNote(t('Done. This phone now has {things}.', { things: whatIsIn(found) }))
  }

  return (
    <div>
      <AppHeader />
      <h1 className="page-title">{t('Settings')}</h1>

      <h2 className="date-head">{t('Language')}</h2>
      <div className="card option-row option-stack">
        <span className="option-sub">{t('The same as your phone, or the one you pick.')}</span>
        <div className="view-toggle theme-toggle four" role="group" aria-label={t('Language')}>
          {[{ id: 'system' as const, name: t('Match phone') }, ...LANGUAGES].map(({ id, name }) => (
            <button
              key={id}
              type="button"
              lang={id === 'system' ? undefined : id}
              className={`view-tab${tongue === id ? ' on' : ''}`}
              aria-pressed={tongue === id}
              onClick={() => {
                setTongue(id)
                chooseLanguage(id)
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {isNative() ? (
        <>
          <h2 className="date-head">{t('Alerts')}</h2>
          <div className="card option-row">
            <span>
              <strong>{t('Kickoff alerts')}</strong>
              <span className="option-sub">
                {t('{n} minutes before each of your games, with where to watch.', { n: ALERT_LEAD_MINUTES })}{' '}
                {followsMoves() ? t('If a kickoff moves while the app is closed, the alert moves with it and you are told.') : t('Open the app every few days so moved kickoffs are picked up.')}
                {kickoffAlerts && checked ? <span className="checked-at"> {t('Kickoffs last checked {ago}.', { ago: agoLabel(checked) })}</span> : null}
              </span>
            </span>
            <button type="button" className={`toggle${kickoffAlerts ? ' on' : ''}`} aria-label={t('Kickoff alerts')} aria-pressed={kickoffAlerts} onClick={() => void toggleAlerts(kickoffAlerts, setKickoffAlerts)}>
              {kickoffAlerts ? t('On') : t('Off')}
            </button>
          </div>
          <div className="card option-row">
            <span>
              <strong>{t('Early games')}</strong>
              <span className="option-sub">{t('A note at 8 in the evening when one of your games starts before 11 the next morning.')}</span>
            </span>
            <button type="button" className={`toggle${eveningNotes ? ' on' : ''}`} aria-label={t('Early games')} aria-pressed={eveningNotes} onClick={() => void toggleAlerts(eveningNotes, setEveningNotes)}>
              {eveningNotes ? t('On') : t('Off')}
            </button>
          </div>
          <GoalSwitches refused={setAlertNote} />
          {alertNote ? <p className="source-note">{alertNote}</p> : null}
          {platform() === 'ios' ? (
            <div className="card option-row">
              <span>
                <strong>Siri</strong>
                <span className="option-sub">{t('Say “What soccer is on tonight with Pitchside?” and Siri reads out your games, their time and the app.')}</span>
              </span>
            </div>
          ) : null}
        </>
      ) : null}

      <h2 className="date-head">{t('Viewing')}</h2>
      <div className="card option-row option-stack">
        <span>
          <strong>{t('Where you watch')}</strong>
          <span className="option-sub">{t('Channels are different in each country. Pick yours, then check your apps.')}</span>
        </span>
        <CountryChoice />
      </div>
      {hasVoices() ? (
        <div className="card option-row option-stack">
          <span>
            <strong>{t('Commentary')}</strong>
            <span className="option-sub">{t('When a game comes in more than one language, this one goes first.')}</span>
          </span>
          <VoiceChoice />
        </div>
      ) : null}
      <div className="card option-row option-stack">
        <span>
          <strong>{t('Time zone')}</strong>
          <span className="option-sub">{t('Kickoffs follow your phone, wherever you are. Pick a place to see every game in its time instead.')}</span>
        </span>
        <ZoneChoice />
      </div>
      <div className="card option-row option-stack">
        <span>
          <strong>{t('Appearance')}</strong>
          <span className="option-sub">{t('Light, dark for night games, or the same as your phone.')}</span>
        </span>
        <div className="view-toggle theme-toggle" role="group" aria-label={t('Appearance')}>
          {(
            [
              ['system', 'Match phone'],
              ['light', 'Light'],
              ['dark', 'Dark'],
            ] as [ThemeChoice, Phrase][]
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
              {t(label)}
            </button>
          ))}
        </div>
      </div>
      <div className="card option-row">
        <span>
          <strong>{t('Hide scores')}</strong>
          <span className="option-sub">
            {shows.news ? t('Scores, tables and headlines stay covered until you ask to see them.') : t('Scores and tables stay covered until you ask to see them.')}
          </span>
        </span>
        <button type="button" className={`toggle${hideScores ? ' on' : ''}`} aria-label={t('Hide scores')} aria-pressed={hideScores} onClick={toggleHideScores}>
          {hideScores ? t('On') : t('Off')}
        </button>
      </div>
      {shows.crests ? (
        <div className="card option-row">
          <span>
            <strong>{t('Pictures')}</strong>
            <span className="option-sub">
              {shows.photos ? t('Club crests, player photos and news pictures. Off shows text badges only.') : t('Club crests. Off shows text badges only.')}
            </span>
          </span>
          <button type="button" className={`toggle${showCrests ? ' on' : ''}`} aria-label={t('Pictures')} aria-pressed={showCrests} onClick={toggleShowCrests}>
            {showCrests ? t('On') : t('Off')}
          </button>
        </div>
      ) : null}

      <h2 className="date-head">{t('Your teams and apps')}</h2>
      <div className="row-gap">
        <Link className="cta secondary wide" to="/clubs">
          {t('Following')} ({follows.length + players.length})
        </Link>
        <Link className="cta secondary wide" to="/watch">
          {t('Apps')} ({servicesHere(subscribed).length})
        </Link>
        <Link className="cta secondary wide" to="/calendar">
          {t('Calendar')}
        </Link>
        <Link className="cta secondary wide" to="/conflicts">
          {t('Overlaps')}
        </Link>
      </div>

      <h2 className="date-head">{t('Move to another phone')}</h2>
      <p className="disclaimer">{t('No account needed. Copy this code, open Pitchside on the other phone, and paste it there under this same heading.')}</p>
      {/* Read aloud it is a hundred loose letters. The button below says what it is for. */}
      <pre className="share-text setup-code" aria-hidden="true">
        {code}
      </pre>
      <button type="button" className="cta wide" onClick={() => void copyCode()}>
        {t('Copy my code')}
      </button>
      <div className="paste-row">
        <SearchBox
          type="text"
          placeholder={t('Paste a code here')}
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          aria-label={t('Paste a code here')}
        />
        <button type="button" className="cta secondary" disabled={!pasted.trim()} onClick={restore}>
          {t('Restore')}
        </button>
      </div>
      <p className="source-note" role="status">
        {note}
      </p>

      <h2 className="date-head">{t('Your privacy')}</h2>
      <div className="card about">
        <p>{t('There is no account. Your teams, players, apps and settings are saved on this phone.')}</p>
        <p>{t('To fetch your games, the app sends our server the teams, players and competitions you follow, never your name. The list of apps you pay for never leaves this phone. If you add the calendar, your calendar app asks our server for the same teams and competitions.')}</p>
        {shows.crests ? (
          <p>
            {shows.news
              ? t('Pictures load straight from API-Football and the news sites, so those sites can see that a phone asked for one. Turn Pictures off above to stop that.')
              : t('Pictures load straight from API-Football, so it can see that a phone asked for one. Turn Pictures off above to stop that.')}
          </p>
        ) : null}
      </div>

      <h2 className="date-head">{t('About')}</h2>
      <div className="card about">
        <p>
          <strong>Pitchside</strong> {__APP_VERSION__}. {t('Every game your teams play this week, in your time zone, and where to watch it in the U.S., Canada and Mexico.')}
        </p>
        <p>
          {t('Schedules, scores, lineups and tables come from API-Football.')} {currentBook().perGame ? `${t('Each game shows its own channel once one is announced.')} ` : ''}
          {currentBook().perGame
            ? t('Until then you see where that competition is usually shown in {place} in the {season} season, last checked on {day}.', blanks)
            : t('Each game shows where that competition is usually shown in {place} in the {season} season, last checked on {day}.', blanks)}{' '}
          {t('Channels can change, so check before kickoff.')}
        </p>
        <Link className="text-btn row-link" to="/sources" state={{ from: { to: '/settings', name: t('Settings') } }}>
          {t('Where our data comes from')} <Sign>›</Sign>
        </Link>
        <p>{t('Pitchside shows no video itself. Buttons open the app or channel. It is not connected with any league, club or broadcaster. Club crests and player pictures belong to their owners and are shown only to tell teams and players apart.')}</p>
      </div>

      {FEEDBACK_EMAIL ? (
        <>
          <h2 className="date-head">{t('Feedback')}</h2>
          <a
            className="cta secondary wide"
            href={`mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(`Pitchside ${__APP_VERSION__}`)}&body=${encodeURIComponent(
              `${[t('What I was doing:'), t('What I expected:'), t('What happened:')].join('\n\n')}\n\n(${count(follows.length, 'team')}, ${count(subscribed.length, 'app')}, ${currentZone()})`,
            )}`}
          >
            {t('Send feedback')}
          </a>
        </>
      ) : null}

      <h2 className="date-head">{t('Start over')}</h2>
      {confirmClear ? (
        <>
          <p className="disclaimer">{t('This removes your teams, players, apps and saved games from this phone. It cannot be undone.')}</p>
          <div className="row-gap">
            <button type="button" className="cta wide" onClick={() => void clearAll()}>
              {t('Yes, erase everything')}
            </button>
            <button type="button" className="cta secondary wide" onClick={() => setConfirmClear(false)}>
              {t('Keep it')}
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="cta secondary wide" onClick={() => setConfirmClear(true)}>
          {t('Erase my data on this phone')}
        </button>
      )}
    </div>
  )
}
