import { getTeam } from '../data/teams'
import { accessFor } from '../data/watch'
import type { DestinationId, Fixture, Team } from '../domain/types'
import { fameOf, weekendDays } from '../services/tonight'
import { CARD, display, ensureFonts, fitLine, mono, toPng, wordmark } from './cardArt'
import { leagueShort, teamName } from './names'
import { SITE_URL } from './site'
import { formatKickoff, longWeekday, zoneName } from './time'
import { count, t } from './words'

/** More than this and the letters get too small for a phone. The best-known games are kept. */
export const MOST_IN_PICTURE = 10

export interface WeekendPlan {
  games: Fixture[]
  /** Games of the fan's this weekend that did not fit. */
  left: number
}

/** The fan's games from Friday to Sunday that are still to come. */
export function weekendPlan(fixtures: Fixture[], now = new Date()): WeekendPlan {
  const days = new Set(weekendDays(now))
  const all = fixtures.filter((f) => (f.status === 'scheduled' || f.status === 'live') && days.has(formatKickoff(f.kickoffUtc).dateKey))
  const kept = [...all].sort((a, b) => Number(Boolean(b.mustWatch)) - Number(Boolean(a.mustWatch)) || fameOf(a) - fameOf(b)).slice(0, MOST_IN_PICTURE)
  return { games: kept.sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc) || fameOf(a) - fameOf(b)), left: all.length - kept.length }
}

/** "Peacock", or both names while the broadcaster has not chosen. Nothing when nobody has said. */
function channelOf(fixture: Fixture, subscribed: DestinationId[]): { name: string; mine: boolean } {
  const access = accessFor(fixture, subscribed)
  if (access.state === 'unknown') return { name: '', mine: false }
  if (access.usual) return { name: t('Usually on {service}', { service: access.destination.shortName }), mine: false }
  return { name: access.either ? access.where.replace(/ \(.*\)$/, '') : access.destination.shortName, mine: access.state === 'owned' || access.state === 'free' }
}

const W = 1080
const EDGE = 64
const HEAD = 326
const DAY = 84
const ROW = 134
const FOOT = 116

function side(ctx: CanvasRenderingContext2D, team: Team | undefined, x: number, y: number, width: number): void {
  ctx.fillStyle = team?.color ?? CARD.green
  ctx.fillRect(x, y - 32, 9, 36)
  ctx.strokeStyle = CARD.line
  ctx.lineWidth = 1.5
  ctx.strokeRect(x, y - 32, 9, 36)
  ctx.fillStyle = CARD.ink
  ctx.textAlign = 'left'
  fitLine(ctx, teamName(team), x + 24, y, width - 24, (size) => display(600, size), 44)
}

/** Split "Peacock or USA Network" where it reads best, so it takes two lines instead of tiny letters. */
function twoLines(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  if (ctx.measureText(text).width <= width) return [text]
  const words = text.split(' ')
  let best = [text]
  let least = Infinity
  for (let i = 1; i < words.length; i += 1) {
    const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const widest = Math.max(...lines.map((line) => ctx.measureText(line).width))
    if (widest < least) {
      least = widest
      best = lines
    }
  }
  return best
}

/**
 * The weekend as a picture for a group chat: when, who and on what. Letters and colors only, no scores and no crests,
 * and it names the sender's own apps only when they said so.
 */
export async function renderWeekendCard({ games, left }: WeekendPlan, subscribed: DestinationId[], options: { includeAccess: boolean }): Promise<Blob | null> {
  if (!games.length) return null
  await ensureFonts()
  const days = new Map<string, Fixture[]>()
  for (const f of games) {
    const { dateKey } = formatKickoff(f.kickoffUtc)
    days.set(dateKey, [...(days.get(dateKey) ?? []), f])
  }
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = HEAD + days.size * DAY + games.length * ROW + FOOT + (left ? 56 : 24)
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // The top: deep green, with the corner of a pitch in it.
  ctx.fillStyle = CARD.sand
  ctx.fillRect(0, 0, W, canvas.height)
  ctx.fillStyle = CARD.pitch
  ctx.fillRect(0, 0, W, HEAD)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, W, HEAD)
  ctx.clip()
  ctx.strokeStyle = 'rgba(251, 248, 240, 0.14)'
  ctx.lineWidth = 6
  for (const r of [120, 330]) {
    ctx.beginPath()
    ctx.arc(W + 10, HEAD + 10, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
  wordmark(ctx, EDGE, 104, 50)
  ctx.fillStyle = CARD.paper
  fitLine(ctx, t('My weekend in soccer').toUpperCase(), EDGE, 214, W - EDGE * 2, (size) => display(700, size), 104, 70)
  ctx.fillStyle = CARD.onPitchMuted
  const [first, last] = [games[0], games[games.length - 1]].map((f) => formatKickoff(f.kickoffUtc).monthDay)
  const range = first === last ? first : t('{first} to {last}|days', { first, last })
  fitLine(ctx, `${range} · ${t('Kickoffs in {zone}', { zone: zoneName(new Date(games[0].kickoffUtc)) })}`.toUpperCase(), EDGE, 272, W - EDGE * 2, mono, 30)

  let y = HEAD
  for (const [day, list] of days) {
    ctx.fillStyle = CARD.green
    ctx.textAlign = 'left'
    ctx.font = display(700, 44)
    ctx.fillText(longWeekday(day).toUpperCase(), EDGE, y + 66)
    y += DAY
    for (const fixture of list) {
      ctx.fillStyle = CARD.line
      ctx.fillRect(EDGE, y, W - EDGE * 2, 2)
      const { clock } = formatKickoff(fixture.kickoffUtc)
      const gap = clock.indexOf(' ')
      const [hour, half] = gap === -1 ? [clock, ''] : [clock.slice(0, gap), clock.slice(gap + 1)]
      ctx.fillStyle = CARD.ink
      ctx.textAlign = 'left'
      ctx.font = display(700, 62)
      ctx.fillText(hour, EDGE, y + 74)
      const wide = ctx.measureText(hour).width
      ctx.fillStyle = CARD.muted
      ctx.font = mono(24)
      ctx.fillText(half, EDGE + wide + 10, y + 74)
      fitLine(ctx, leagueShort(fixture.leagueId), EDGE, y + 110, 214, mono, 22, 18)

      // Where, at the right end: filled when it is one of the sender's own apps and they chose to say so.
      const { name, mine } = channelOf(fixture, options.includeAccess ? subscribed : [])
      ctx.font = display(600, 34)
      const lines = name ? twoLines(ctx, name, 236) : []
      const widest = Math.min(236, Math.max(0, ...lines.map((line) => ctx.measureText(line).width)))
      const box = lines.length ? { w: widest + 36, h: lines.length > 1 ? 88 : 60 } : { w: 0, h: 0 }
      if (lines.length) {
        const [x, top] = [W - EDGE - box.w, y + ROW / 2 - box.h / 2 + 1]
        ctx.beginPath()
        ctx.roundRect(x, top, box.w, box.h, 14)
        const filled = options.includeAccess && mine
        ctx.fillStyle = filled ? CARD.pitch : CARD.paper
        ctx.fill()
        if (!filled) {
          ctx.strokeStyle = CARD.line
          ctx.lineWidth = 2
          ctx.stroke()
        }
        ctx.fillStyle = filled ? CARD.paper : CARD.ink
        ctx.textAlign = 'center'
        lines.forEach((line, i) => fitLine(ctx, line, x + box.w / 2, lines.length > 1 ? top + 37 + i * 36 : top + 42, 236, (size) => display(600, size), 34, 22))
      }

      const names = W - EDGE - box.w - 28 - 300
      side(ctx, getTeam(fixture.homeTeamId), 300, y + 56, names)
      side(ctx, getTeam(fixture.awayTeamId), 300, y + 108, names)
      y += ROW
    }
  }
  ctx.fillStyle = CARD.line
  ctx.fillRect(EDGE, y, W - EDGE * 2, 2)
  ctx.textAlign = 'left'
  ctx.fillStyle = CARD.muted
  if (left) {
    ctx.font = mono(26)
    ctx.fillText(t('And {games} more', { games: count(left, 'game') }), EDGE, y + 46)
    y += 36
  }
  fitLine(ctx, t('Channels can change, so check before kickoff.'), EDGE, y + 58, W - EDGE * 2, mono, 24)
  ctx.fillStyle = CARD.green
  fitLine(ctx, SITE_URL.replace(/^https?:\/\//, ''), EDGE, y + 98, W - EDGE * 2, mono, 26)
  return toPng(canvas)
}
