import { useEffect, useMemo, useState } from 'react'
import { formatKickoff, phoneZone } from '../lib/time'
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

  return (
    <div className="zone-choice">
      <span className="picker">
        <select aria-label="Time zone" value={timeZone ?? ''} onChange={(event) => chooseTimeZone(event.target.value || null)}>
          <option value="">Match phone ({cityOf(phone)})</option>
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
        It is {formatKickoff(now.toISOString(), shown).weekday} {formatKickoff(now.toISOString(), shown).clock} in {cityOf(shown)}.
      </span>
    </div>
  )
}
