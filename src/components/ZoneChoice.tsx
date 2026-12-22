import { useEffect, useMemo, useState } from 'react'
import { formatKickoff, phoneZone } from '../lib/time'
import { t } from '../lib/words'
import { cityOf, zoneGroups } from '../lib/zones'
import { useAppState } from '../stores/AppState'

/** Whose clock the kickoffs follow: the phone's own, or any place the fan picks. */
export function ZoneChoice() {
  const { country, timeZone, chooseTimeZone } = useAppState()
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000)
    return () => window.clearInterval(id)
  }, [])
  const groups = useMemo(() => zoneGroups(country, timeZone), [country, timeZone])
  const phone = phoneZone()
  const shown = timeZone ?? phone
  const here = formatKickoff(now.toISOString(), shown)

  return (
    <div className="zone-choice">
      <span className="picker">
        <select aria-label={t('Time zone')} value={timeZone ?? ''} onChange={(event) => chooseTimeZone(event.target.value || null)}>
          <option value="">{t('Match phone ({city})', { city: cityOf(phone) })}</option>
          {groups.map((group) => (
            <optgroup key={group.name} label={group.name}>
              {group.zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </span>
      <span className="option-sub">
        {t('It is {weekday} {time} in {city}.', { weekday: here.weekday, time: here.clock, city: cityOf(shown) })}
      </span>
    </div>
  )
}
