import { AppHeader } from '../components/AppHeader'
import { ClubPicker } from '../components/ClubPicker'
import { count, t } from '../lib/words'
import { useAppState } from '../stores/AppState'

export function Clubs() {
  const { follows, players } = useAppState()
  const competitions = follows.filter((id) => id.startsWith('league:')).length
  const mine = [
    [follows.length - competitions, 'team'],
    [competitions, 'competition'],
    [players.length, 'player'],
  ] as const
  return (
    <div>
      <AppHeader />
      <h1 className="page-title">{t('Following')}</h1>
      <p className="disclaimer">
        {follows.length === 0
          ? t('Pick a club, a country or a competition to start your week.')
          : `${mine.filter(([n]) => n > 0).map(([n, word]) => count(n, word)).join(', ')}. ${t('Tap one to add or remove it.')}`}
      </p>
      <ClubPicker />
    </div>
  )
}
