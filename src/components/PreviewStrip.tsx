import { leavePreview, shows } from '../lib/edition'
import { t } from '../lib/words'

/** On the website, while it shows what the stores would get: what is missing, and the way back. */
export function PreviewStrip() {
  return (
    <aside className="preview-strip" aria-label={t('Preview')}>
      <p>{shows.crests ? t('Store version: without News and player photos.') : t('Store version: without News, player photos and club crests.')}</p>
      <button type="button" className="text-btn" onClick={leavePreview}>
        {t('Back to the full app')}
      </button>
    </aside>
  )
}
