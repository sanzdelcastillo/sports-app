/**
 * What a chat shows for a shared game: a line of text and a picture, in the language, the country and the time zone of
 * the fan who shared it. Never a score: a chat keeps the card for as long as the message, and somebody in it may not
 * have watched yet.
 */
import type { Country } from '../data/rights'
import { getTeam } from '../data/teams'
import { sureOutlets } from '../data/watch'
import type { Fixture, Team } from '../domain/types'
import { inkOn } from '../lib/color'
import { leagueName, leagueShort, matchupOf, teamName } from '../lib/names'
import { formatKickoff, zoneName } from '../lib/time'
import { capital, language, said, t, type Language } from '../lib/words'
import { isZone } from '../lib/zones'
import { mapFixture, type AfFixture } from '../services/apiFootball'
import { attachBroadcasts, listingsNeeded, type ListingEvent } from '../services/broadcasts'
import { setFan, type Fan } from './calendar'

export { isZone }

export interface GameCard {
  language: Language
  title: string
  description: string
  /** The picture, 1200 by 630, for the server to turn into a PNG. */
  svg: string
}

/** Whose clock a card follows when the link does not say. */
const HOME_ZONE: Record<Country, string> = { us: 'America/New_York', ca: 'America/Toronto', mx: 'America/Mexico_City' }

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Letters small enough for the text to stay inside `width`. The condensed letters are about 0.42 of their size wide. */
const sizeFor = (text: string, width: number, most: number, each = 0.43) => Math.round(Math.min(most, width / Math.max(1, text.length * each)))

function side(team: Team | undefined, x: number): string {
  const name = teamName(team)
  const code = (team?.shortName ?? '?').slice(0, 4)
  const color = team?.color ?? '#17643F'
  return `
  <circle cx="${x}" cy="286" r="92" fill="${color}" stroke="#FBF8F0" stroke-width="6"/>
  <text x="${x}" y="308" class="d b" font-size="62" fill="${inkOn(color)}" text-anchor="middle">${escape(code)}</text>
  <text x="${x}" y="438" class="d s" font-size="${sizeFor(name, 420, 48)}" fill="#FBF8F0" text-anchor="middle">${escape(name)}</text>`
}

function draw(game: Fixture, zone: string, where: string): string {
  const kick = formatKickoff(game.kickoffUtc, zone)
  const noTime = game.statusDetail === 'Time TBD'
  const off = game.status === 'postponed'
  const middle = off ? said(game.statusDetail ?? 'Postponed') : noTime ? 'vs' : kick.clock
  const under = off || noTime ? '' : zoneName(new Date(game.kickoffUtc), zone)
  const league = leagueName(game.leagueId).toUpperCase()
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <style>.d{font-family:'Barlow Condensed'}.b{font-weight:700}.s{font-weight:600}.m{font-family:'IBM Plex Mono';font-weight:500}</style>
  <rect width="1200" height="630" fill="#0E3C29"/>
  <g fill="none" stroke="#FBF8F0" stroke-opacity="0.12" stroke-width="5"><circle cx="600" cy="300" r="212"/><path d="M600 0V88M600 582V630"/></g>
  <text x="64" y="96" class="d b" font-size="50" fill="#FBF8F0">PITCH<tspan fill="#E5A62E">SIDE</tspan></text>
  <text x="1136" y="76" class="m" font-size="${sizeFor(league, 560, 25, 0.61)}" fill="#FBF8F0" fill-opacity="0.72" text-anchor="end">${escape(league)}</text>
  <text x="1136" y="112" class="m" font-size="25" fill="#FBF8F0" fill-opacity="0.72" text-anchor="end">${escape(kick.day.toUpperCase())}</text>
  ${side(getTeam(game.homeTeamId), 236)}
  ${side(getTeam(game.awayTeamId), 964)}
  <text x="600" y="${under ? 318 : 330}" class="d b" font-size="${sizeFor(middle, 330, 104)}" fill="#FBF8F0" text-anchor="middle">${escape(middle)}</text>
  <text x="600" y="364" class="m" font-size="26" fill="#FBF8F0" fill-opacity="0.72" text-anchor="middle">${escape(under.toUpperCase())}</text>
  <rect x="64" y="502" width="1072" height="80" rx="12" fill="#FBF8F0" fill-opacity="0.09"/>
  <text x="600" y="556" class="d s" font-size="${sizeFor(where, 1000, 42)}" fill="#E5A62E" text-anchor="middle">${escape(where.toUpperCase())}</text>
</svg>`
}

/** One game's card. Like the calendar, it first says which channel listings it needs. */
export function planCard(row: AfFixture, fan: Fan, asked: string | null, now = new Date()): { listings: { slug: string; day: string }[]; write: (listings: Record<string, ListingEvent[]>) => GameCard } | null {
  setFan(fan)
  const game = mapFixture(row)
  if (!game) return null
  const zone = isZone(asked) ? asked : HOME_ZONE[fan.country]
  const near = Math.abs(new Date(game.kickoffUtc).getTime() - now.getTime()) < 14 * 24 * 60 * 60 * 1000
  const wanted = fan.country === 'us' && near ? listingsNeeded([game]) : { days: [], read: () => ({}) }
  return {
    listings: wanted.days,
    write: (listings) => {
      setFan(fan)
      const [told] = attachBroadcasts([game], wanted.read(listings))
      const outlets = sureOutlets(told, 3)
      const where = outlets ? t('Watch: {channel}', { channel: outlets }) : t('See where to watch it')
      const kick = formatKickoff(told.kickoffUtc, zone)
      const when = told.status === 'postponed' ? said(told.statusDetail ?? 'Postponed') : `${capital(kick.day)}${told.statusDetail === 'Time TBD' ? '' : `, ${kick.clock} ${zoneName(new Date(told.kickoffUtc), zone)}`}`
      return {
        language: language(),
        title: `${matchupOf(getTeam(told.homeTeamId), getTeam(told.awayTeamId))} · ${leagueShort(told.leagueId)}`,
        description: `${when}. ${where}. ${t('Open it to see the game in your own time zone.')}`,
        svg: draw(told, zone, where),
      }
    },
  }
}
