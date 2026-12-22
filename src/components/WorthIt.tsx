import { useState } from 'react'
import type { Fixture } from '../domain/types'
import { useLoad } from '../lib/useLoad'
import { t, type Phrase } from '../lib/words'
import { worthOf, type Worth } from '../lib/worth'
import { fetchMatchReport } from '../services/matchExtras'

const ANSWER: Record<Worth, { words: Phrase; marks: number }> = {
  must: { words: "Yes. Don't miss this one.", marks: 3 },
  good: { words: "Yes, it's a good game.", marks: 2 },
  recap: { words: 'The highlights will do.', marks: 1 },
}

function Answer({ fixture }: { fixture: Fixture }) {
  const [load] = useLoad(fixture, fetchMatchReport)
  if (load.state === 'loading') return <p className="worth" role="status">{t('Having a look, without telling you…')}</p>
  // Without the goals and chances there is still the result, which is enough for a careful answer.
  const { words, marks } = ANSWER[worthOf(fixture, load.state === 'ready' ? load.data : null)]
  return (
    <p className="worth" role="status">
      <span className="worth-marks" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <span key={n} className={n <= marks ? 'on' : undefined} />
        ))}
      </span>
      <span>
        <strong>{t(words)}</strong>
        <span className="option-sub">{t('Worked out from the goals and chances. It says nothing about the score.')}</span>
      </span>
    </p>
  )
}

/** "Worth your time?" for a finished game whose score is covered. Nothing is looked up until the fan asks. */
export function WorthIt({ fixture }: { fixture: Fixture }) {
  const [asked, setAsked] = useState(false)
  if (fixture.status !== 'final') return null
  if (asked) return <Answer fixture={fixture} />
  return (
    <button type="button" className="cta secondary worth-ask" onClick={() => setAsked(true)}>
      {t('Worth my time?')}
    </button>
  )
}
