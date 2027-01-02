/** The tabs of a game's page, and when each one is there. */
import type { Fixture } from '../domain/types'
import type { Phrase } from './words'

export type GameTab = 'match' | 'watch' | 'preview' | 'history' | 'lineups' | 'table' | 'calendar'

const ahead = (f: Pick<Fixture, 'status'>) => f.status === 'scheduled'

/** History stands third before, during and after a game, so a fan finds it where they left it. */
const TABS: { id: GameTab; label: Phrase; when?: (f: Pick<Fixture, 'status'>) => boolean }[] = [
  { id: 'match', label: 'Match|tab', when: (f) => !ahead(f) },
  { id: 'watch', label: 'Watch|tab' },
  { id: 'preview', label: 'Preview|tab', when: ahead },
  { id: 'history', label: 'History|tab' },
  { id: 'lineups', label: 'Lineups|tab' },
  { id: 'table', label: 'Table|tab', when: (f) => !ahead(f) },
  { id: 'calendar', label: 'Calendar', when: ahead },
]

export const tabsFor = (fixture: Pick<Fixture, 'status'>) => TABS.filter((one) => !one.when || one.when(fixture))
