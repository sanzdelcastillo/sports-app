import { getLeague, isDynamicLeagueId, leagueIdFromFollow, registerLeagues, shortLeagueName } from '../data/leagues'
import { canonicalFollow, getTeam, registerTeams } from '../data/teams'
import { isCountry, isVoice, type Country, type VoiceChoice } from '../data/rights'
import { isKnownService } from '../data/watch'
import type { DestinationId, League } from '../domain/types'
import { isZone } from './zones'
import { PLAYER_PHOTO } from '../services/apiFootball'
import type { FollowedPlayer } from '../services/players'

export interface Setup {
  follows: string[]
  subscribed: DestinationId[]
  watchLater: string[]
  hideScores: boolean
  players?: FollowedPlayer[]
  /** Where the fan watches. Absent in codes from before there was a choice. */
  country?: Country
  /** The place whose time the fan picked. Absent when kickoffs follow the phone. */
  timeZone?: string
  /** The commentary the fan picked. Absent when it follows the app's language. */
  voice?: VoiceChoice
}

const PREFIX = 'PS1.'
const MAX_FOLLOWS = 200

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(code: string): string {
  const padded = code.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (code.length % 4)) % 4)
  const bin = atob(padded)
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

/**
 * A pasteable code carrying a fan's whole setup. No account needed.
 * f follows · s apps · w saved games · h hide scores, as in the first version, plus what the other phone may never have
 * heard of: c clubs [id, name, short name, country, league] · l leagues [id, name, country, kind] · p players
 * [id, name, club id, club name] · k the country whose channels to show · z the time zone and v the commentary, when the
 * fan picked one. Older versions ignore the letters they do not know.
 */
export function encodeSetup(setup: Setup): string {
  const follows = setup.follows.map(canonicalFollow)
  const clubs = follows
    .filter((id) => /^t\d+$/.test(id))
    .map(getTeam)
    .filter((t) => t !== undefined)
    .map((t) => [t.providerId, t.name, t.shortName, t.country, t.leagueId])
  const leagues = follows
    .map(leagueIdFromFollow)
    .filter((id) => id !== null && isDynamicLeagueId(id))
    .map((id) => getLeague(id!))
    .map((l) => [l.providerId, l.name, l.country ?? '', l.kind === 'Cup' ? 'C' : l.kind === 'League' ? 'L' : ''])
  const players = (setup.players ?? []).map((p) => [p.id, p.fullName ?? p.name, p.teamProviderId ?? '', p.teamName ?? '', p.name])
  const compact = {
    f: follows,
    s: setup.subscribed,
    w: setup.watchLater,
    h: setup.hideScores ? 1 : 0,
    ...(clubs.length ? { c: clubs } : {}),
    ...(leagues.length ? { l: leagues } : {}),
    ...(players.length ? { p: players } : {}),
    ...(setup.country ? { k: setup.country } : {}),
    ...(setup.timeZone ? { z: setup.timeZone } : {}),
    ...(setup.voice ? { v: setup.voice } : {}),
  }
  return PREFIX + toBase64Url(JSON.stringify(compact))
}

const text = (v: unknown, max = 80): string => (typeof v === 'string' ? v.slice(0, max) : '')
const number = (v: unknown): string => (/^\d{1,9}$/.test(String(v)) ? String(v) : '')
const lists = (v: unknown): unknown[][] => (Array.isArray(v) ? v.filter((x): x is unknown[] => Array.isArray(x)) : [])
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

/** Read a code, and introduce the clubs and leagues it carries so the follows have names straight away. */
export function decodeSetup(raw: string): Setup | null {
  // Pasted from a message, a long code often arrives broken over several lines.
  const code = raw.replace(/\s+/g, '')
  if (!code.startsWith(PREFIX)) return null
  try {
    const parsed = JSON.parse(fromBase64Url(code.slice(PREFIX.length))) as Record<string, unknown>
    registerLeagues(
      lists(parsed.l)
        .filter((l) => number(l[0]) && text(l[1]))
        .slice(0, MAX_FOLLOWS)
        .map<League>((l) => ({
          id: `l${number(l[0])}`,
          name: text(l[1]),
          shortName: shortLeagueName(text(l[1])),
          accent: '#0E3C29',
          providerId: number(l[0]),
          country: text(l[2]) || undefined,
          kind: l[3] === 'C' ? 'Cup' : l[3] === 'L' ? 'League' : undefined,
        })),
    )
    registerTeams(
      lists(parsed.c)
        .filter((c) => number(c[0]) && text(c[1]))
        .slice(0, MAX_FOLLOWS)
        .map((c) => ({
          id: `t${number(c[0])}`,
          name: text(c[1]),
          shortName: text(c[2], 6) || text(c[1]).slice(0, 3).toUpperCase(),
          leagueId: text(c[4], 20) || 'other',
          country: text(c[3]),
          stadium: '',
          badgeUrl: `https://media.api-sports.io/football/teams/${number(c[0])}.png`,
          providerId: number(c[0]),
          color: '#17643F',
          colorSecondary: '#FBF8F0',
          followable: true,
        })),
    )
    const players = lists(parsed.p)
      .filter((p) => number(p[0]) && text(p[1]))
      .map<FollowedPlayer>((p) => ({
        id: number(p[0]),
        name: text(p[4]) || text(p[1]),
        fullName: text(p[1]),
        photo: PLAYER_PHOTO(number(p[0])),
        teamProviderId: number(p[2]) || undefined,
        teamName: text(p[3]) || undefined,
      }))
    return {
      follows: strings(parsed.f).slice(0, MAX_FOLLOWS),
      subscribed: strings(parsed.s).filter((id): id is DestinationId => isKnownService(id)),
      watchLater: strings(parsed.w).slice(0, MAX_FOLLOWS),
      hideScores: parsed.h === 1 || parsed.h === true,
      // Absent in codes from older versions: leave the players on this phone alone.
      players: 'p' in parsed ? players : undefined,
      country: isCountry(parsed.k) ? parsed.k : undefined,
      timeZone: isZone(parsed.z) ? parsed.z : undefined,
      voice: isVoice(parsed.v) ? parsed.v : undefined,
    }
  } catch {
    return null
  }
}
