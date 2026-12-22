import { useState } from 'react'
import { t } from '../lib/words'
import { openExternal } from '../native/external'
import type { Headline } from '../services/news'
import { useAppState } from '../stores/AppState'

function ago(iso: string | null): string {
  if (!iso) return ''
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (mins < 60) return t('{n}m', { n: mins })
  const h = Math.round(mins / 60)
  return h < 24 ? t('{n}h', { n: h }) : t('{n}d', { n: Math.round(h / 24) })
}

/**
 * One story: title, source and age, with the publisher's picture when the feed has one.
 * `lead` makes it the big top story. The picture comes straight from the publisher; if it fails to load
 * (or pictures are switched off in Settings) the row is simply text, as before.
 */
export function HeadlineRow({ h, lead = false }: { h: Headline; lead?: boolean }) {
  const { showCrests } = useAppState()
  const [failed, setFailed] = useState(0)
  const wanted = lead ? [h.imageLarge, h.image] : [h.image]
  const sources = showCrests ? wanted.filter((s): s is string => Boolean(s)) : []
  const src = sources[failed]

  return (
    <a
      className={`headline${src ? ' has-pic' : ''}${src && lead ? ' lead' : ''}`}
      href={h.link}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => {
        e.preventDefault()
        void openExternal(h.link)
      }}
    >
      {src ? (
        <span className="headline-pic">
          <img
            src={src}
            alt=""
            loading={lead ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed((n) => n + 1)}
          />
        </span>
      ) : null}
      <span className="headline-text">
        <span className="headline-title">{h.title}</span>
        <span className="headline-meta mono-label">
          {h.source}
          {h.publishedAt ? ` · ${ago(h.publishedAt)}` : ''}
        </span>
      </span>
    </a>
  )
}
