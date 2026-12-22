/**
 * Names that come from the data source (clubs, countries, competitions, injuries), in the language of the fan. The
 * source writes in English, and everything the app works out by name keeps using that; only what is drawn goes through
 * here. The Spanish is in src/words/es-names.ts.
 */
import { getLeague } from '../data/leagues'
import type { League, LeagueId, Team } from '../domain/types'
import { countryName, foldText } from './text'
import { capital, language, nameFor, sourceFor, t } from './words'

/** "Saudi-Arabia" → "Saudi Arabia", "Arabia Saudita". */
export function countryLabel(source: string | null | undefined): string {
  const name = countryName(source)
  return nameFor('countries', name) ?? name
}

/** What to ask the source for when a fan types a country in Spanish: "suiza" → "Switzerland". Anything else stays as typed. */
export function sourceWords(typed: string): string {
  const q = foldText(typed).trim()
  return (q.length > 2 ? sourceFor('countries', (name) => foldText(name) === q) : undefined) ?? typed
}

/** A club or a national team as the source writes it: "Germany" → "Alemania", "Mexico U20" → "México Sub-20". */
export function sideName(source: string): string {
  if (language() === 'en') return source
  const [, base, age, women] = /^(.*?)(?: U-?(\d{2}))?( Women| Femenil| W)?$/.exec(source) ?? [source, source]
  const own = nameFor('teams', base) ?? nameFor('countries', countryName(base)) ?? base
  return `${own}${age ? ` Sub-${age}` : ''}${women ? ' Femenil' : ''}`
}

export function teamName(team: Pick<Team, 'name'> | undefined): string {
  return team ? sideName(team.name) : ''
}

/** "Arsenal vs Chelsea". */
export function matchupOf(home: Team | undefined, away: Team | undefined): string {
  return `${teamName(home) || t('Home')} vs ${teamName(away) || t('Away')}`
}

/** For the leagues nobody wrote down by hand: the English words the source uses in their names. */
const IN_SPANISH: [RegExp, string][] = [
  [/^Super Cup\b/g, 'Supercopa'],
  [/^League Cup\b/g, 'Copa de la Liga'],
  [/^Cup\b/g, 'Copa'],
  [/\bReserve League\b/g, 'Liga de Reservas'],
  [/\b(1st|First) Division\b/g, 'Primera División'],
  [/\b(2nd|Second) Division\b/g, 'Segunda División'],
  [/\b(3rd|Third) Division\b/g, 'Tercera División'],
  [/\bFriendlies\b/g, 'Amistosos'],
  [/\bGroup\b/g, 'Grupo'],
  [/\bPlay-offs\b/g, 'Playoffs'],
  [/ - Promotion\b/g, ' - Ascenso'],
  [/ - Relegation\b/g, ' - Descenso'],
  [/\bQualification\b/g, 'Clasificación'],
  [/( -)? Women\b/g, ' Femenil'],
]

const inSpanish = (name: string) => IN_SPANISH.reduce((out, [from, to]) => out.replace(from, to), name)

const labels = new Map<string, [name: string, short: string]>()

/** The name, and the short one for buttons and rows. */
function labelsOf(league: League): [name: string, short: string] {
  if (language() === 'en') return [league.name, league.shortName]
  const key = `${league.id}|${league.name}`
  let made = labels.get(key)
  if (!made) {
    const own = nameFor('leagues', league.providerId ?? league.id)?.split('|')
    if (own) made = [own[0], own[1] ?? own[0]]
    else {
      made = [inSpanish(league.name), inSpanish(league.shortName)]
    }
    labels.set(key, made)
  }
  return made
}

const leagueOf = (league: League | LeagueId): League => (typeof league === 'string' ? getLeague(league) : league)

export function leagueName(league: League | LeagueId): string {
  return labelsOf(leagueOf(league))[0]
}

export function leagueShort(league: League | LeagueId): string {
  return labelsOf(leagueOf(league))[1]
}

/** With the country where the name alone says little: "Serie A · Brazil". */
export function leagueTitle(league: League): string {
  const name = leagueName(league)
  const country = league.country && league.country !== 'World' ? countryLabel(league.country) : ''
  return country && !name.toLowerCase().includes(country.toLowerCase()) ? `${name} · ${country}` : name
}

/** A competition known only by the source's name for it, as in a player's record: "World Cup", "Friendlies". */
export function sourceLeague(name: string): string {
  if (language() === 'en') return name
  return nameFor('terms', name.trim().toLowerCase()) ?? inSpanish(name)
}

/** A word or two the source writes in English ("Goalkeeper", "Goal cancelled"), or nothing when we have no Spanish for it. */
export function termOf(source: string | null | undefined): string | undefined {
  const text = source?.trim()
  if (!text) return undefined
  return language() === 'en' ? text : nameFor('terms', text.toLowerCase())
}

/** "Goalkeeper", "Portero". */
export function positionName(source: string | null | undefined): string | undefined {
  const own = termOf(source)
  return own && capital(own)
}

/** "Knee Injury" → "knee injury", "lesión de rodilla". Nothing when we have no Spanish for it: the sentence reads well without. */
export function injuryName(source: string | null | undefined): string {
  // "ACL" stays as it is.
  if (language() === 'en') {
    return (source ?? '')
      .replace(/^Knee Injury - ACL$/i, 'ACL injury')
      .replace(/^Jumpers\b/i, "Jumper's")
      .replace(/[A-Z][a-z][A-Za-z]*/g, (word) => word.toLowerCase())
  }
  const text = (source ?? '').trim().toLowerCase()
  const where = /^(.*) (?:injury|problems?|knock|strain|pain)$/.exec(text)?.[1]
  const part = where ? nameFor('terms', `body ${where}`) : undefined
  return nameFor('terms', text) ?? (part ? `lesión ${part}` : '')
}

/** Headings inside a table: "Group A", "Eastern Conference", "Primera A, Clausura 2025, Group B". */
export function groupName(source: string): string {
  if (language() === 'en') return source
  return source
    .replace(/\bEastern Conference\b|^East$/, 'Conferencia Este')
    .replace(/\bWestern Conference\b|^West$/, 'Conferencia Oeste')
    .replace(/\bChampionship (Round|Group)\b/, 'Grupo por el título')
    .replace(/\bRelegation (Round|Group)\b/, 'Grupo por el descenso')
    .replace(/\bQualifying Round\b/, 'Ronda de clasificación')
    .replace(/\bPlacement Group\b/, 'Grupo de posiciones')
    .replace(/\bRegular season\b/i, 'Temporada regular')
    .replace(/\bGroup Stage\b/, 'Fase de grupos')
    .replace(/\bLeague ([A-D])\b/, 'Liga $1')
    .replace(/\bGroup ([A-Z\d])\b/, 'Grupo $1')
    .replace(/\bMain Round\b/, 'Ronda principal')
    .replace(/\bOverall\b/, 'Total')
    .replace(/\bQuadrangular\b/, 'Cuadrangular')
    .replace(/^Ranking of third-placed teams$/, 'Mejores terceros')
}
