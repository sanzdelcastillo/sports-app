import { count } from '../lib/words'

/** One service, or everything, with its number of games set apart: "Azteca 7 1" would read as one long number. */
export function ServiceChip({ name, games, on, onPick }: { name: string; games: number; on: boolean; onPick: () => void }) {
  return (
    <button type="button" role="tab" aria-selected={on} className={`league-chip${on ? ' on' : ''}`} aria-label={`${name}, ${count(games, 'game')}`} onClick={onPick}>
      {name}
      <span className="chip-games">{games}</span>
    </button>
  )
}
