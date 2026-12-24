/**
 * Names that come from the data source (clubs, countries, competitions, injuries), in the language of the fan. The
 * source writes in English, and everything the app works out by name keeps using that; only what is drawn goes through
 * here. The Spanish is in src/words/es-names.ts, the French in fr-names.ts.
 */
import { getLeague } from '../data/leagues'
import type { League, LeagueId, Team } from '../domain/types'
import { countryName, foldText } from './text'
import { capital, language, nameFor, sourceFor, t, type Language } from './words'

/** For the names nobody wrote down by hand: the English words the source uses, and what they are in the fan's language. */
interface Rules {
  /** "U20". */
  youth: (age: string) => string
  /** After the name of a women's side. */
  women: string
  /** "knee injury", from "in the knee". */
  injury: (where: string) => string
  /** In the names of competitions. */
  leagues: [RegExp, string][]
  /** Headings inside a table. */
  groups: [RegExp, string][]
}

const RULES: Record<Exclude<Language, 'en'>, Rules> = {
  es: {
    youth: (age) => ` Sub-${age}`,
    women: ' Femenil',
    injury: (where) => `lesión ${where}`,
    leagues: [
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
      [/( -)? Women\b(?!['’])/g, ' Femenil'],
    ],
    groups: [
      [/\bEastern Conference\b|^East$/, 'Conferencia Este'],
      [/\bWestern Conference\b|^West$/, 'Conferencia Oeste'],
      [/\bChampionship (Round|Group)\b/, 'Grupo por el título'],
      [/\bRelegation (Round|Group)\b/, 'Grupo por el descenso'],
      [/\bQualifying Round\b/, 'Ronda de clasificación'],
      [/\bPlacement Group\b/, 'Grupo de posiciones'],
      [/\bRegular season\b/i, 'Temporada regular'],
      [/\bGroup Stage\b/, 'Fase de grupos'],
      [/\bLeague ([A-D])\b/, 'Liga $1'],
      [/\bGroup ([A-Z\d])\b/, 'Grupo $1'],
      [/\bMain Round\b/, 'Ronda principal'],
      [/\bOverall\b/, 'Total'],
      [/\bQuadrangular\b/, 'Cuadrangular'],
      [/^Ranking of third-placed teams$/, 'Mejores terceros'],
    ],
  },
  fr: {
    youth: (age) => ` U${age}`,
    women: ' (F)',
    injury: (where) => `blessure ${where}`,
    leagues: [
      [/^Super Cup\b/g, 'Supercoupe'],
      [/^League Cup\b/g, 'Coupe de la Ligue'],
      [/^Cup\b/g, 'Coupe'],
      [/\bReserve League\b/g, 'Ligue des réserves'],
      [/\b(1st|First) Division\b/g, 'Première division'],
      [/\b(2nd|Second) Division\b/g, 'Deuxième division'],
      [/\b(3rd|Third) Division\b/g, 'Troisième division'],
      [/\bFriendlies\b/g, 'Matchs amicaux'],
      [/\bGroup\b/g, 'Groupe'],
      [/\bPlay-offs\b/g, 'Séries éliminatoires'],
      [/ - Promotion\b/g, ' - Promotion'],
      [/ - Relegation\b/g, ' - Relégation'],
      [/\bQualification\b/g, 'Qualifications'],
      [/( -)? Women\b(?!['’])/g, ' féminine'],
    ],
    groups: [
      [/\bEastern Conference\b|^East$/, "Association de l'Est"],
      [/\bWestern Conference\b|^West$/, "Association de l'Ouest"],
      [/\bChampionship (Round|Group)\b/, 'Groupe du titre'],
      [/\bRelegation (Round|Group)\b/, 'Groupe de relégation'],
      [/\bQualifying Round\b/, 'Tour de qualification'],
      [/\bPlacement Group\b/, 'Groupe de classement'],
      [/\bRegular season\b/i, 'Saison régulière'],
      [/\bGroup Stage\b/, 'Phase de groupes'],
      [/\bLeague ([A-D])\b/, 'Ligue $1'],
      [/\bGroup ([A-Z\d])\b/, 'Groupe $1'],
      [/\bMain Round\b/, 'Tour principal'],
      [/\bOverall\b/, 'Général'],
      [/\bQuadrangular\b/, 'Quadrangulaire'],
      [/^Ranking of third-placed teams$/, 'Meilleurs troisièmes'],
    ],
  },
}

/** The rules of the fan's language, or nothing in English, where the source's own words will do. */
const rules = (): Rules | null => {
  const own = language()
  return own === 'en' ? null : RULES[own]
}
const rewritten = (name: string, list: [RegExp, string][]) => list.reduce((out, [from, to]) => out.replace(from, to), name)

/** "Saudi-Arabia" → "Saudi Arabia", "Arabia Saudita". */
export function countryLabel(source: string | null | undefined): string {
  const name = countryName(source)
  return nameFor('countries', name) ?? name
}

/** What to ask the source for when a fan types a country in their own language: "suiza" → "Switzerland". Anything else stays as typed. */
export function sourceWords(typed: string): string {
  const q = foldText(typed).trim()
  return (q.length > 2 ? sourceFor('countries', (name) => foldText(name) === q) : undefined) ?? typed
}

/** A club or a national team as the source writes it: "Germany" → "Alemania", "Mexico U20" → "México Sub-20", "Mexique U20". */
export function sideName(source: string): string {
  const own = rules()
  if (!own) return source
  const [, base, age, women] = /^(.*?)(?: U-?(\d{2}))?( Women| Femenil| W)?$/.exec(source) ?? [source, source]
  const name = nameFor('teams', base) ?? nameFor('countries', countryName(base)) ?? base
  return `${name}${age ? own.youth(age) : ''}${women ? own.women : ''}`
}

export function teamName(team: Pick<Team, 'name'> | undefined): string {
  return team ? sideName(team.name) : ''
}

/** The same without the word for a women's side, where everything around it is about the women's game. */
export function plainName(team: Pick<Team, 'name'> | undefined): string {
  return teamName(team).replace(/ (Women|Femenil|\(F\))$/, '')
}

/** "Arsenal vs Chelsea", in French "Arsenal c. Chelsea". */
export function matchupOf(home: Team | undefined, away: Team | undefined): string {
  return `${teamName(home) || t('Home')} ${t('vs')} ${teamName(away) || t('Away')}`
}

const labels = new Map<string, [name: string, short: string]>()

/** The name, and the short one for buttons and rows. */
function labelsOf(league: League): [name: string, short: string] {
  const ruled = rules()
  if (!ruled) return [league.name, league.shortName]
  // The server speaks every language in turn, so the language is part of the key.
  const key = `${language()}|${league.id}|${league.name}`
  let made = labels.get(key)
  if (!made) {
    const own = nameFor('leagues', league.providerId ?? league.id)?.split('|')
    made = own ? [own[0], own[1] ?? own[0]] : [rewritten(league.name, ruled.leagues), rewritten(league.shortName, ruled.leagues)]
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
  const own = rules()
  return own ? (nameFor('terms', name.trim().toLowerCase()) ?? rewritten(name, own.leagues)) : name
}

/** A word or two the source writes in English ("Goalkeeper", "Goal cancelled"), or nothing when we have no word of our own for it. */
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

/** "Knee Injury" → "knee injury", "lesión de rodilla", "blessure au genou". Nothing when we have no word for it: the sentence reads well without. */
export function injuryName(source: string | null | undefined): string {
  const own = rules()
  // "ACL" stays as it is.
  if (!own) {
    return (source ?? '')
      .replace(/^Knee Injury - ACL$/i, 'ACL injury')
      .replace(/^Jumpers\b/i, "Jumper's")
      .replace(/[A-Z][a-z][A-Za-z]*/g, (word) => word.toLowerCase())
  }
  const text = (source ?? '').trim().toLowerCase()
  const where = /^(.*) (?:injury|problems?|knock|strain|pain)$/.exec(text)?.[1]
  const part = where ? nameFor('terms', `body ${where}`) : undefined
  return nameFor('terms', text) ?? (part ? own.injury(part) : '')
}

/** Headings inside a table: "Group A", "Eastern Conference", "Primera A, Clausura 2025, Group B". */
export function groupName(source: string): string {
  const own = rules()
  return own ? rewritten(source, own.groups) : source
}
