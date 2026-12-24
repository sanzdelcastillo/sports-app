import { getTeam } from '../data/teams'
import { accessFor, currentBook, tongueOf } from '../data/watch'
import type { DestinationId, Fixture, Prediction, Team } from '../domain/types'
import { CARD, ensureFonts, toPng, wordmark } from './cardArt'
import { inkOn } from './color'
import { leagueName, matchupOf, teamName } from './names'
import { SITE_URL } from './site'
import { currentZone, formatKickoff, zoneName } from './time'
import { capital, language, said, t } from './words'

export function gameShareUrl(fixture: Fixture): string {
  return `${SITE_URL}/game/${fixture.id}`
}

/** Whose clock and channels the card of a shared link shows when the link says nothing: the server's own defaults. */
const PLAIN = { country: 'us', zone: 'America/New_York' }

/**
 * The same address for a chat. The picture there is drawn by our server, which cannot know who sent it, so the link
 * says in which language, country and time zone to write it, as the message around it already does.
 */
export function gameChatUrl(fixture: Fixture): string {
  const { country } = currentBook()
  const zone = currentZone()
  const asked = [language() === 'en' ? '' : `l=${language()}`, country === PLAIN.country ? '' : `c=${country}`, zone === PLAIN.zone ? '' : `z=${zone}`].filter(Boolean)
  return gameShareUrl(fixture) + (asked.length ? `?${asked.join('&')}` : '')
}

function whereLine(fixture: Fixture, subscribed: DestinationId[]): string {
  const access = accessFor(fixture, subscribed)
  if (access.state === 'unknown') return said(currentBook().noListing)
  if (access.state === 'pending') return t('On {channel}', { channel: access.where })
  const name = access.destination.shortName + tongueOf(access.destination)
  return access.state === 'free' ? t('Free on {service}', { service: name }) : t('On {channel}', { channel: name })
}

/** Plain text for WhatsApp / iMessage: kickoff in the sender's zone, where to watch, the call, a link. */
export function gameShareText(fixture: Fixture, subscribed: DestinationId[], prediction?: Prediction | null): string {
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)
  const kick = formatKickoff(fixture.kickoffUtc)
  const lines = [
    `${matchupOf(home, away)} · ${leagueName(fixture.leagueId)}`,
    `${capital(kick.day)} · ${kick.clock} ${zoneName(new Date(fixture.kickoffUtc))}`,
    whereLine(fixture, subscribed),
  ]
  if (prediction) lines.push(t('My call: {score}', { score: `${home?.shortName ?? t('Home')} ${prediction.home}–${prediction.away} ${away?.shortName ?? t('Away')}` }))
  lines.push('', t('See it in your own time zone: {link}', { link: gameChatUrl(fixture) }))
  return lines.join('\n')
}

/* ---------- image card (canvas, no external images, so it never taints) ---------- */

const W = 1080
const H = 1080
const { paper: PAPER, amber: AMBER, onPitchMuted: MUTED } = CARD

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke?: string) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.lineWidth = 6
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
}

function team(ctx: CanvasRenderingContext2D, side: Team | undefined, x: number, y: number, score?: number) {
  const color = side?.color ?? CARD.green
  circle(ctx, x, y, 96, color, PAPER)
  ctx.fillStyle = inkOn(color)
  ctx.font = '700 64px "Barlow Condensed", "Arial Narrow", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText((side?.shortName ?? '?').slice(0, 4), x, y + 2)
  ctx.fillStyle = PAPER
  ctx.font = '600 44px "Barlow Condensed", "Arial Narrow", sans-serif'
  ctx.textBaseline = 'alphabetic'
  const name = teamName(side)
  ctx.fillText(name.length > 18 ? `${name.slice(0, 17)}…` : name, x, y + 150)
  if (score !== undefined) {
    ctx.font = '700 104px "Barlow Condensed", "Arial Narrow", sans-serif'
    ctx.fillStyle = AMBER
    ctx.fillText(String(score), x, y + 258)
  }
}

/** Renders the share card as a PNG blob. Text and shapes only: club crests come from another site and would block the export. */
export async function renderGameCard(fixture: Fixture, subscribed: DestinationId[], prediction?: Prediction | null): Promise<Blob | null> {
  await ensureFonts()
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)
  const kick = formatKickoff(fixture.kickoffUtc)

  // Background: deep pitch with a faint centre circle and halfway line
  ctx.fillStyle = CARD.pitch
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = 'rgba(251, 248, 240, 0.12)'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(W / 2, H / 2 + 20, 250, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(W / 2, 0)
  ctx.lineTo(W / 2, H)
  ctx.stroke()

  wordmark(ctx, 72, 108, 56)

  // League + date, top right
  ctx.textAlign = 'right'
  ctx.font = '500 30px "IBM Plex Mono", monospace'
  ctx.fillStyle = MUTED
  ctx.fillText(leagueName(fixture.leagueId).toUpperCase().slice(0, 34), W - 72, 84)
  ctx.fillText(kick.day.toUpperCase(), W - 72, 126)

  // Teams
  team(ctx, home, 270, 400, prediction?.home)
  team(ctx, away, 810, 400, prediction?.away)
  ctx.textAlign = 'center'
  ctx.fillStyle = MUTED
  ctx.font = '600 44px "Barlow Condensed", "Arial Narrow", sans-serif'
  ctx.fillText(prediction ? t('My call').toUpperCase() : 'VS', W / 2, prediction ? 676 : 415)

  // Kickoff time, big, clear of the line under it ("p.m." reaches lower than "PM")
  ctx.fillStyle = PAPER
  ctx.font = '700 132px "Barlow Condensed", "Arial Narrow", sans-serif'
  ctx.fillText(kick.clock, W / 2, 836)
  ctx.font = '500 30px "IBM Plex Mono", monospace'
  ctx.fillStyle = MUTED
  ctx.fillText(`${zoneName(new Date(fixture.kickoffUtc))} · ${t('Shows in your time zone at the link')}`.toUpperCase(), W / 2, 896, W - 144)

  // Where to watch band
  ctx.fillStyle = 'rgba(251, 248, 240, 0.08)'
  ctx.fillRect(72, 930, W - 144, 86)
  ctx.fillStyle = AMBER
  ctx.font = '600 40px "Barlow Condensed", "Arial Narrow", sans-serif'
  ctx.fillText(whereLine(fixture, subscribed).toUpperCase(), W / 2, 986, W - 200)

  return toPng(canvas)
}
