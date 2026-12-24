import { useEffect, useState } from 'react'
import { t, type Phrase } from '../lib/words'
import { goalsOffered, myAddress } from '../native/goals'
import type { NoteKind } from '../server/goalNotes'
import { useAppState } from '../stores/AppState'
import { AlertSwitch } from './AlertSwitch'

const KINDS: { kind: NoteKind; label: Phrase; about: Phrase }[] = [
  { kind: 'goals', label: 'Goals', about: 'The moment it counts, with the scorer and the app the game is on.' },
  { kind: 'cards', label: 'Red cards', about: 'Who has to go, and the score.' },
  { kind: 'ends', label: 'Half-time and full time', about: 'The score at the break and at the end.' },
  { kind: 'lineups', label: 'Lineups', about: 'When both teams are named, about an hour before kickoff.' },
]

/** The alerts that come from our server while a game is on. They stay away until the server can send them. */
export function GoalSwitches() {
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

  return (
    <div className="card goal-switches">
      <p className="option-sub">
        {t('While your teams play. Games you saved for later stay quiet.')}
        {hideScores ? ` ${t('You hide scores, so only the lineups ring.')}` : ''}
      </p>
      {KINDS.map(({ kind, label, about }) => {
        const others = goalKinds.filter((k) => k !== kind)
        return (
          <AlertSwitch key={kind} name={t(label)} on={goalKinds.includes(kind)} set={(on) => setGoalKinds(on ? [...others, kind] : others)}>
            {t(about)}
          </AlertSwitch>
        )
      })}
      <p className="source-note">{t('For these, our server keeps the address Apple gave this phone and the teams you follow, and nothing else. Switch them all off and it forgets both.')}</p>
    </div>
  )
}
