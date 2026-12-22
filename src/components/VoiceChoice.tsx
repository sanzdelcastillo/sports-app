import type { VoiceChoice as Choice } from '../data/rights'
import { currentBook, voiceNow } from '../data/watch'
import { t, type Phrase } from '../lib/words'
import { useAppState } from '../stores/AppState'

const NAMES: Record<Choice, Phrase> = { en: 'English|voice', es: 'Spanish|voice', fr: 'French|voice', any: 'Either|voice' }

/** True where games come in more than one language. In Mexico everything is in Spanish, so there is nothing to pick. */
export const hasVoices = () => currentBook().voices.length > 1

/** Which commentary goes first when a game comes in more than one. */
export function VoiceChoice() {
  const { chooseVoice } = useAppState()
  const now = voiceNow()
  return (
    <div className="view-toggle country-toggle" role="group" aria-label={t('Commentary')}>
      {([...currentBook().voices, 'any'] as Choice[]).map((id) => (
        <button key={id} type="button" className={`view-tab${now === id ? ' on' : ''}`} aria-pressed={now === id} onClick={() => chooseVoice(id)}>
          {t(NAMES[id])}
        </button>
      ))}
    </div>
  )
}
