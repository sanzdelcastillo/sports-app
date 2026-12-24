import { useEffect, useState } from 'react'
import { t, type Phrase } from '../lib/words'
import { goalsOffered, myAddress } from '../native/goals'
import type { NoteKind } from '../server/goalNotes'
import { useAppState } from '../stores/AppState'

const KINDS: { kind: NoteKind; label: Phrase; about: Phrase }[] = [
  { kind: 'goals', label: 'Goals', about: 'The moment it counts, with the scorer and the app the game is on.' },
  { kind: 'cards', label: 'Red cards', about: 'Who has to go, and the score.' },
  { kind: 'ends', label: 'Half-time and full time', about: 'The score at the break and at the end.' },
  { kind: 'lineups', label: 'Lineups', about: 'When both teams are named, about an hour before kickoff.' },
]

/** The alerts that come from our server while a game is on. They stay away until the server can send them. */
export function GoalSwitches({ refused }: { refused: (note: string | null) => void }) {
  const { goalKinds, setGoalKinds, hideScores } = useAppState()
  const [offered, setOffered] = useState(false)
  useEffect(() => {
    let here = true
    void goalsOffered().then((on) => {
      if (here) setOffered(on)
      if (on) void myAddress()
    })
    return () => {
      here = false
    }
  }, [])
  if (!offered) return null

  async function toggle(kind: NoteKind, on: boolean) {
    const ok = await setGoalKinds(on ? goalKinds.filter((k) => k !== kind) : [...goalKinds, kind])
    refused(!on && !ok ? t('Notifications are off for Pitchside in your phone settings.') : null)
  }

  return (
    <div className="card goal-switches">
      <p className="option-sub">
        {t('While your teams play. Games you saved for later stay quiet.')}
        {hideScores ? ` ${t('You hide scores, so only the lineups ring.')}` : ''}
      </p>
      {KINDS.map(({ kind, label, about }) => {
        const on = goalKinds.includes(kind)
        return (
          <div key={kind} className="option-row">
            <span>
              <strong>{t(label)}</strong>
              <span className="option-sub">{t(about)}</span>
            </span>
            <button type="button" className={`toggle${on ? ' on' : ''}`} aria-label={t(label)} aria-pressed={on} onClick={() => void toggle(kind, on)}>
              {on ? t('On') : t('Off')}
            </button>
          </div>
        )
      })}
      <p className="source-note">{t('For these, our server keeps the address Apple gave this phone and the teams you follow, and nothing else. Switch them all off and it forgets both.')}</p>
    </div>
  )
}
