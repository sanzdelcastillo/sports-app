import { useEffect, useState } from 'react'
import type { Fixture } from '../domain/types'
import { t } from '../lib/words'
import { goalsOffered } from '../native/goals'
import { aboutPhone } from '../native/liveScore'
import { fitsLockScreen, showOnLock, takeOffLock } from '../native/lockScreen'
import { useAppState } from '../stores/AppState'

/** Puts this game's score on the lock screen while it is played. Only on an iPhone that can, once our server can keep it right. */
export function LockScreenButton({ fixture }: { fixture: Fixture }) {
  const { subscribed, hideScores, isSavedForLater, country } = useAppState()
  const [phone, setPhone] = useState<{ can: boolean; practice: boolean }>({ can: false, practice: false })
  const [on, setOn] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let here = true
    void Promise.all([aboutPhone(), goalsOffered()]).then(([about, offered]) => {
      if (!here) return
      setPhone({ can: about.lockScreen && offered, practice: Boolean(about.practice) })
      setOn(about.showing.includes(fixture.id))
    })
    return () => {
      here = false
    }
  }, [fixture.id])
  if (!phone.can || !(on || phone.practice || fitsLockScreen(fixture))) return null

  async function press() {
    if (on) {
      await takeOffLock(fixture.id)
      setOn(false)
      return
    }
    const shown = await showOnLock(fixture, subscribed, hideScores || isSavedForLater(fixture.id), country)
    setOn(shown)
    setFailed(!shown)
  }

  return (
    <>
      <button type="button" className={`cta secondary wide lock-button${on ? ' on' : ''}`} aria-pressed={on} onClick={() => void press()}>
        {on ? t('On your lock screen. Tap to take it off') : t('Show the score on your lock screen')}
      </button>
      {failed ? <p className="source-note">{t('Your iPhone does not let Pitchside show it. Look in Settings, Pitchside, Live Activities.')}</p> : null}
    </>
  )
}
