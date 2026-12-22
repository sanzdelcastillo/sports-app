import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { servicesHere } from '../data/watch'
import { formatKickoff } from '../lib/time'
import { useDay } from '../lib/useDay'
import { count, t } from '../lib/words'
import { dayFromNow, dayWord, evening } from '../services/tonight'
import { useAppState } from '../stores/AppState'
import { TvIcon } from './icons'

const whenFirst = (games: number, time: string) => (games === 1 ? t('at {time}', { time }) : t('first at {time}', { time }))

/**
 * The way into "Tonight on your apps" from My Week, saying what is there before the fan taps. Loads after the week
 * itself. Once tonight is over it is about tomorrow.
 */
export function TonightCard({ ready }: { ready: boolean }) {
  const { subscribed } = useAppState()
  const today = useDay(dayFromNow(0), { wait: !ready, scores: false })
  const tonight = useMemo(() => (today.games ? evening(today.games, subscribed) : null), [today.games, subscribed])
  const over = tonight !== null && tonight.yours.length === 0
  const next = useDay(dayFromNow(1), { wait: !over, scores: false })
  const tomorrow = useMemo(() => (over && next.games ? evening(next.games, subscribed) : null), [over, next.games, subscribed])

  const useTomorrow = Boolean(tomorrow?.yours.length)
  const plan = useTomorrow ? tomorrow! : tonight
  const live = plan?.yours.filter((f) => f.status === 'live').length ?? 0
  const first = plan?.yours.find((f) => f.status === 'scheduled')
  const line = !servicesHere(subscribed).length
    ? t('Tell it what you pay for, and it lists every game you can watch')
    : !plan
      ? t('Every game you can watch with what you have')
      : plan.yours.length === 0
        ? t('Nothing more today. See the days ahead')
        : [count(plan.yours.length, 'game'), live ? t('{n} on now', { n: live }) : null, !live && first ? whenFirst(plan.yours.length, formatKickoff(first.kickoffUtc).clock) : null].filter(Boolean).join(', ')

  const title = t('{day} on your apps', { day: dayWord(useTomorrow ? 1 : 0) })

  return (
    <Link className="card tonight-card" to={useTomorrow ? '/tonight?day=1' : '/tonight'} aria-label={`${title}. ${line}`}>
      <TvIcon width={22} height={22} aria-hidden="true" />
      <span className="tonight-words">
        <strong>{title}</strong>
        <span className="option-sub">{line}</span>
      </span>
      <span className="tonight-go" aria-hidden="true">
        ›
      </span>
    </Link>
  )
}
