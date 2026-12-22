import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { EmptyState } from '../components/EmptyState'
import { addedCalendar, calendarLink, MAX_IN_CALENDAR, rememberCalendar } from '../lib/calendarLink'
import { buildIcs, downloadIcs } from '../lib/ics'
import { count } from '../lib/text'
import { openExternal } from '../native/external'
import { platform } from '../native/platform'
import { useAppState } from '../stores/AppState'

/** iPhones, iPads and Macs open the first kind of link in Apple's own Calendar; everything else is better off with Google. */
function appleFirst(): boolean {
  if (platform() !== 'web') return platform() === 'ios'
  return typeof navigator !== 'undefined' && /iPhone|iPad|Macintosh/.test(navigator.userAgent)
}

export function MyCalendar() {
  const { follows, country, week, subscribed } = useAppState()
  const link = useMemo(() => calendarLink(follows, country), [follows, country])
  const [added, setAdded] = useState(addedCalendar)
  const [note, setNote] = useState<string | null>(null)

  if (!link) {
    return (
      <div>
        <AppHeader />
        <EmptyState title="Your games in your calendar" body="Pick your clubs, countries or whole competitions first. Their games are what goes in." actionTo="/clubs" actionLabel="Choose teams" />
      </div>
    )
  }

  const outdated = added !== null && added !== link.key
  const done = () => {
    rememberCalendar(link.key)
    setAdded(link.key)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link!.https)
      setNote('Copied. In your calendar, look for “add by URL” or “subscribe from web”, and paste it there.')
      done()
    } catch {
      setNote('Copying did not work. Press and hold the address below to select it.')
    }
  }

  const apple = (
    <a key="apple" className={`cta wide${appleFirst() ? '' : ' secondary'}`} href={link.webcal} onClick={done}>
      Add to Apple Calendar
    </a>
  )
  const google = (
    <a
      key="google"
      className={`cta wide${appleFirst() ? ' secondary' : ''}`}
      href={link.google}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => {
        event.preventDefault()
        done()
        void openExternal(link.google)
      }}
    >
      Add to Google Calendar
    </a>
  )
  const coming = week.fixtures.filter((f) => f.status !== 'final' && f.status !== 'postponed')

  return (
    <div>
      <AppHeader />
      <Link className="back" to="/">
        ← My Week
      </Link>
      <h1 className="page-title">Your games in your calendar</h1>
      <p className="disclaimer">
        Add it once. Every game of the {count(follows.length, 'team or competition', 'teams and competitions')} you follow shows up for the rest of the season, with where to
        watch. When a kickoff moves or a channel is announced, your calendar changes by itself.
      </p>

      {outdated ? (
        <div className="card notice" role="status">
          <strong>You changed who you follow or where you watch</strong>
          <p>The calendar you added still has the old list. Add it again here, then delete the old “Pitchside” calendar.</p>
        </div>
      ) : null}

      <div className="stack calendar-buttons">
        {appleFirst() ? [apple, google] : [google, apple]}
        <button type="button" className="cta secondary wide" onClick={() => void copy()}>
          Copy the address (Outlook and others)
        </button>
      </div>
      {note ? (
        <p className="source-note" role="status">
          {note}
        </p>
      ) : null}
      {note ? (
        <pre className="share-text calendar-address" aria-label="Calendar address">
          {link.https}
        </pre>
      ) : null}
      {link.left ? <p className="source-note">One calendar holds {MAX_IN_CALENDAR} teams and competitions, so {link.left} of yours are not in it.</p> : null}

      <h2 className="date-head">Good to know</h2>
      <div className="card about">
        <p>Your calendar app decides how often it looks for changes: an iPhone a few times a day, Google about once a day.</p>
        <p>Scores are never included, and games do not mark you as busy.</p>
        <p>The address holds the teams and competitions you follow and your country. It has no name in it and nothing about the apps you pay for.</p>
      </div>

      <h2 className="date-head">Just this week, once</h2>
      <p className="disclaimer">A file with the games still to come this week. It does not update itself.</p>
      <button type="button" className="cta secondary wide" disabled={coming.length === 0} onClick={() => downloadIcs('my-week', buildIcs(coming, subscribed, 'My Week'))}>
        {coming.length ? `Download ${count(coming.length, 'game')}` : 'No games left this week'}
      </button>
    </div>
  )
}
