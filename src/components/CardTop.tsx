import { useEffect, useRef, useState } from 'react'
import { getTeam } from '../data/teams'
import type { DestinationId, Fixture, Prediction } from '../domain/types'
import { leagueName, matchupOf } from '../lib/names'
import { gameChatUrl, gameShareText, renderGameCard } from '../lib/shareGame'
import { t } from '../lib/words'
import { shareGame } from '../native/external'
import { useAppState } from '../stores/AppState'
import { ShareIcon } from './icons'

/** Long enough for the page itself to come first. */
const DRAW_AFTER_MS = 400
const NOTE_MS = 4000

const draw = (game: { fixture: Fixture; subscribed: DestinationId[]; call: Prediction | null }) =>
  renderGameCard(game.fixture, game.subscribed, game.call).catch(() => null)

/**
 * The top line of a game's card: the competition, and the icon that shares the game. One tap opens the phone's own
 * share sheet, so the picture is drawn beforehand: a browser only opens that sheet straight from a tap.
 */
export function CardTop({ fixture }: { fixture: Fixture }) {
  const { subscribed, predictions } = useAppState()
  const call = predictions[fixture.id] ?? null
  // Everything the picture says is in the message too, so a new message is what asks for a new picture.
  const text = gameShareText(fixture, subscribed, call)
  const latest = useRef({ fixture, subscribed, call })
  useEffect(() => {
    latest.current = { fixture, subscribed, call }
  })
  const drawn = useRef<{ text: string; image: Blob | null } | null>(null)
  const [note, setNote] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(() => {
      void draw(latest.current).then((image) => {
        if (!cancelled) drawn.current = { text, image }
      })
    }, DRAW_AFTER_MS)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [text])

  useEffect(() => {
    if (!note) return
    const timer = window.setTimeout(() => setNote(null), NOTE_MS)
    return () => window.clearTimeout(timer)
  }, [note])

  async function share() {
    const home = getTeam(fixture.homeTeamId)
    const away = getTeam(fixture.awayTeamId)
    // No waiting when the picture is ready: see above.
    const image = drawn.current?.text === text ? drawn.current.image : await draw({ fixture, subscribed, call })
    const result = await shareGame({
      title: matchupOf(home, away),
      text,
      url: gameChatUrl(fixture),
      image,
      filename: `pitchside-${home?.shortName ?? 'home'}-${away?.shortName ?? 'away'}.png`.toLowerCase(),
    })
    if (result === 'copied') setNote(t('Copied. Paste it into any chat.'))
    else if (result === 'failed') setNote(t("Sharing didn't work. Try again."))
  }

  return (
    <>
      <div className="match-head">
        <span role="status">{note}</span>
        {note ? null : leagueName(fixture.leagueId)}
      </div>
      <button type="button" className="share-corner" aria-label={t('Share this game')} title={t('Share this game')} onClick={() => void share()}>
        <ShareIcon width={22} height={22} aria-hidden="true" />
      </button>
    </>
  )
}
