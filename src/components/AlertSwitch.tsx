import { useState, type ReactNode } from 'react'
import { t } from '../lib/words'
import { platform } from '../native/platform'

/** How long the phone may think before the fan hears what the app is waiting for. */
const PATIENCE_MS = 3000

interface Props {
  name: string
  /** What rings, in a sentence. */
  children: ReactNode
  on: boolean
  /** Comes back with whether the phone allows it. */
  set: (on: boolean) => Promise<boolean>
  className?: string
}

/** The switch of one kind of alert. A press always shows something, also when the phone says no, or says nothing. */
export function AlertSwitch({ name, children, on, set, className = '' }: Props) {
  const [note, setNote] = useState<'asking' | 'refused' | null>(null)

  async function press() {
    const waiting = on ? undefined : setTimeout(() => setNote('asking'), PATIENCE_MS)
    const allowed = await set(!on).catch(() => false)
    clearTimeout(waiting)
    setNote(!on && !allowed ? 'refused' : null)
  }

  return (
    <div className={`option-row alert-row ${className}`}>
      <span>
        <strong>{name}</strong>
        <span className="option-sub">{children}</span>
      </span>
      <button type="button" className={`toggle${on ? ' on' : ''}`} aria-label={name} aria-pressed={on} onClick={() => void press()}>
        {on ? t('On') : t('Off')}
      </button>
      {/* Always here, so that a screen reader says what appears in it. */}
      <span className="alert-note" role="status">
        {note === 'asking' ? t('Your phone asks you first. No question on the screen? Close Pitchside, open it again and tap once more.') : null}
        {note === 'refused' ? (
          <>
            {t('Notifications are off for Pitchside in your phone settings.')}
            {platform() === 'ios' ? <a href="app-settings:">{t('Open settings')}</a> : null}
          </>
        ) : null}
      </span>
    </div>
  )
}
