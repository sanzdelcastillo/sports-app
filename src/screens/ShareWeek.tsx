import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { buildIcs, downloadIcs } from '../lib/ics'
import { buildWeekText } from '../lib/shareWeek'
import { canShare as canShareNative, shareText } from '../native/external'
import { useAppState } from '../stores/AppState'

type CopyState = 'idle' | 'copied' | 'failed'

export function ShareWeek() {
  const { week, subscribed, loading } = useAppState()
  const [includeAccess, setIncludeAccess] = useState(true)
  const [copyState, setCopyState] = useState<CopyState>('idle')

  const text = useMemo(
    () => buildWeekText(week.fixtures, subscribed, { includeAccess }),
    [week.fixtures, subscribed, includeAccess],
  )

  const canShare = canShareNative()
  /** Nothing to share until the week has arrived. */
  const waiting = loading && week.fixtures.length === 0

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
    window.setTimeout(() => setCopyState('idle'), 2000)
  }

  async function share() {
    try {
      await shareText("This week's games", text)
    } catch {
      /* cancelled, or sharing is not available here */
    }
  }

  return (
    <div>
      <AppHeader />
      <Link className="back" to="/">
        ← My Week
      </Link>
      <h1 className="page-title">Share my week</h1>
      <p className="disclaimer">
        Your games as plain text, ready for a message or an email. Times are in your time zone.
      </p>

      <div className="card option-row">
        <span>
          <strong>Say which games are in my apps</strong>
          <span className="option-sub">Turn off when your friend has different apps.</span>
        </span>
        <button
          type="button"
          aria-label="Say which games are in my apps"
          className={`toggle${includeAccess ? ' on' : ''}`}
          aria-pressed={includeAccess}
          onClick={() => setIncludeAccess((v) => !v)}
        >
          {includeAccess ? 'On' : 'Off'}
        </button>
      </div>

      <div className="row-gap" style={{ margin: '2px 0 12px' }}>
        <button type="button" className="cta glass-pill wide" disabled={waiting} onClick={() => void copy()}>
          {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Not copied. Select the text' : 'Copy text'}
        </button>
        {canShare ? (
          <button type="button" className="cta glass-pill wide" disabled={waiting} onClick={() => void share()}>
            Share…
          </button>
        ) : null}
      </div>

      <pre className="share-text" aria-label="Your week as text">
        {waiting ? 'Loading your week…' : text}
      </pre>

      <h2 className="display-head" style={{ marginTop: 20 }}>Or add the whole week to a calendar</h2>
      <p className="disclaimer">
        One file with every game still to come. If a kickoff moves, download it again: most calendars update the game instead of adding it twice.
      </p>
      <button
        type="button"
        className="cta glass-pill wide"
        disabled={waiting}
        onClick={() =>
          downloadIcs(
            'my-week',
            buildIcs(
              week.fixtures.filter((f) => f.status !== 'final' && f.status !== 'postponed'),
              subscribed,
              'My Week',
            ),
          )
        }
      >
        Download calendar file
      </button>

      <p className="lock-note">No scores are included, so nothing is given away.</p>
    </div>
  )
}
