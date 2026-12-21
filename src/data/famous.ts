import type { LeagueId } from '../domain/types'

/**
 * The clubs and countries most fans look for, with the names fans actually type ("man utd", "spurs", "uswnt").
 * Used three ways: search answers instantly from here, these come first in any search, and `name` replaces the data
 * source's own spelling ("U.N.A.M. - Pumas", "NJ/NY Gotham FC W"). Ids are the data source's, checked December 21, 2026.
 */
export interface Famous {
  id: string
  name: string
  country: string
  leagueId: LeagueId
  /** Other names fans type, plain lower case. */
  also: string[]
  women: boolean
  /** Position in this list: lower is better known. */
  rank: number
  /** The short form fans know, where the data source's own is odd ("ANG" for LA Galaxy, "NOT" for Nottingham Forest). */
  code?: string
}

type Row = [id: number, name: string, also?: string]

const CODES: Record<number, string> = {
  // MLS
  1608: 'ATL', 16489: 'ATX', 1614: 'MTL', 18310: 'CLT', 1607: 'CHI', 1610: 'COL', 1613: 'CLB', 1615: 'DC', 2242: 'CIN', 1597: 'DAL',
  1600: 'HOU', 9568: 'MIA', 1616: 'LAFC', 1605: 'LA', 1612: 'MIN', 9569: 'NSH', 1609: 'NE', 1604: 'NYC', 1602: 'RBNY', 1598: 'ORL',
  1599: 'PHI', 1617: 'POR', 1606: 'RSL', 25484: 'SD', 1596: 'SJ', 1595: 'SEA', 1611: 'SKC', 20787: 'STL', 1601: 'TOR', 1603: 'VAN',
  // NWSL
  18450: 'ACFC', 22943: 'BAY', 27377: 'BOS', 2997: 'CHI', 27378: 'DEN', 2998: 'HOU', 16487: 'KC', 3003: 'GFC', 2999: 'NC', 3000: 'ORL',
  3001: 'POR', 16488: 'LOU', 18451: 'SD', 3002: 'SEA', 3004: 'UTA', 3005: 'WAS',
  // Liga MX
  2287: 'AME', 2278: 'GDL', 2295: 'CAZ', 2286: 'PUM', 2279: 'TIG', 2282: 'MTY', 2281: 'TOL', 2283: 'ATS', 2289: 'LEO', 2292: 'PAC',
  2285: 'SAN', 2280: 'TIJ', 2288: 'NEC', 2290: 'QRO', 2291: 'PUE', 2314: 'ASL', 2298: 'JUA', 2312: 'ATE',
  // England
  66: 'AVL', 51: 'BHA', 65: 'NFO', 39: 'WOL', 48: 'WHU', 60: 'WBA', 62: 'SHU', 72: 'QPR', 1837: 'WXM',
  // Women's national teams
  1718: 'USA', 1729: 'MEX', 1717: 'CAN', 1721: 'ENG', 1736: 'ESP', 1726: 'BRA',
}

const MEN: [country: string, leagueId: LeagueId, rows: Row[]][] = [
  ['Spain', 'laliga', [[541, 'Real Madrid', 'madrid|rmcf|los blancos'], [529, 'Barcelona', 'barca|barsa|fcb|fc barcelona|blaugrana']]],
  ['England', 'epl', [
    [33, 'Manchester United', 'man utd|man united|man u|manu|mufc|manchester utd'],
    [40, 'Liverpool', 'lfc|liverpool fc'],
    [42, 'Arsenal', 'gunners|afc|arsenal fc'],
    [50, 'Manchester City', 'man city|mcfc|manchester c'],
    [49, 'Chelsea', 'cfc|chelsea fc'],
    [47, 'Tottenham Hotspur', 'spurs|thfc|tottenham'],
  ]],
  ['USA', 'mls', [[9568, 'Inter Miami', 'miami|messi|inter miami cf|imcf']]],
  ['France', 'ligue1', [[85, 'Paris Saint-Germain', 'psg|paris sg|paris st germain|paris saint germain']]],
  ['Germany', 'bundesliga', [[157, 'Bayern Munich', 'bayern munchen|fc bayern|fcb|bayern'], [165, 'Borussia Dortmund', 'bvb|dortmund']]],
  ['Italy', 'seriea', [[496, 'Juventus', 'juve|juventus fc'], [489, 'AC Milan', 'milan|acm|rossoneri'], [505, 'Inter Milan', 'inter|internazionale|inter milano|nerazzurri'], [492, 'Napoli', 'ssc napoli|naples'], [497, 'AS Roma', 'roma|rome']]],
  ['Mexico', 'ligamx', [
    [2287, 'Club América', 'america|club america|aguilas'],
    [2278, 'Chivas Guadalajara', 'chivas|guadalajara|chivas de guadalajara'],
    [2295, 'Cruz Azul', 'la maquina'],
    [2286, 'Pumas UNAM', 'pumas|unam'],
    [2279, 'Tigres UANL', 'tigres|uanl'],
    [2282, 'Monterrey', 'rayados|cf monterrey'],
    [2281, 'Toluca', 'diablos rojos'],
    [2283, 'Atlas', 'atlas fc'],
    [2289, 'León', 'leon|club leon'],
    [2292, 'Pachuca', 'cf pachuca|tuzos'],
    [2285, 'Santos Laguna', 'santos'],
    [2280, 'Tijuana', 'xolos|club tijuana'],
    [2288, 'Necaxa'],
    [2290, 'Querétaro', 'queretaro|gallos blancos'],
    [2291, 'Puebla', 'club puebla'],
    [2314, 'Atlético San Luis', 'san luis|atletico de san luis'],
    [2298, 'FC Juárez', 'juarez|bravos'],
    [2312, 'Atlante', 'atlante fc'],
  ]],
  ['Saudi Arabia', 'saudipro', [[2939, 'Al-Nassr', 'al nassr|nassr|ronaldo|cristiano'], [2932, 'Al-Hilal', 'al hilal|hilal'], [2938, 'Al-Ittihad', 'al ittihad|ittihad'], [2929, 'Al-Ahli', 'al ahli|ahli']]],
  ['Spain', 'laliga', [[530, 'Atlético Madrid', 'atletico|atleti|atletico madrid|atletico de madrid'], [543, 'Real Betis', 'betis'], [531, 'Athletic Club', 'athletic bilbao|bilbao'], [536, 'Sevilla', 'sevilla fc'], [533, 'Villarreal'], [532, 'Valencia', 'valencia cf'], [548, 'Real Sociedad', 'la real|sociedad']]],
  ['USA', 'mls', [
    [1605, 'LA Galaxy', 'la galaxy|galaxy|los angeles galaxy'],
    [1616, 'LAFC', 'lafc|los angeles fc|la fc'],
    [1604, 'New York City FC', 'nycfc|nyc fc|new york city'],
    [1602, 'New York Red Bulls', 'rbny|red bulls|ny red bulls|nyrb'],
    [1595, 'Seattle Sounders', 'sounders|seattle'],
    [1608, 'Atlanta United', 'atlanta|atl utd|atlanta utd'],
    [1617, 'Portland Timbers', 'timbers|portland'],
    [1613, 'Columbus Crew', 'crew|columbus'],
    [1599, 'Philadelphia Union', 'philly union|union|philadelphia'],
    [2242, 'FC Cincinnati', 'cincinnati|fcc'],
    [1598, 'Orlando City', 'orlando|orlando city sc'],
    [16489, 'Austin FC', 'austin'],
    [18310, 'Charlotte FC', 'charlotte'],
    [9569, 'Nashville SC', 'nashville'],
    [25484, 'San Diego FC', 'san diego'],
    [20787, 'St. Louis City', 'st louis|saint louis|stl city|st louis city sc'],
    [1607, 'Chicago Fire', 'chicago'],
    [1610, 'Colorado Rapids', 'rapids|colorado'],
    [1615, 'D.C. United', 'dc united|dcu|dc utd'],
    [1597, 'FC Dallas', 'dallas'],
    [1600, 'Houston Dynamo', 'dynamo|houston'],
    [1612, 'Minnesota United', 'loons|minnesota|mnufc'],
    [1609, 'New England Revolution', 'revs|revolution|new england'],
    [1606, 'Real Salt Lake', 'rsl|salt lake'],
    [1596, 'San Jose Earthquakes', 'quakes|san jose|earthquakes'],
    [1611, 'Sporting Kansas City', 'sporting kc|skc|kansas city'],
  ]],
  ['Canada', 'mls', [[1601, 'Toronto FC', 'tfc|toronto'], [1603, 'Vancouver Whitecaps', 'whitecaps|vancouver|vwfc'], [1614, 'CF Montréal', 'montreal|cf montreal|impact']]],
  ['England', 'epl', [
    [34, 'Newcastle United', 'newcastle|nufc|magpies|toon'],
    [66, 'Aston Villa', 'villa|avfc'],
    [45, 'Everton', 'efc|toffees'],
    [51, 'Brighton & Hove Albion', 'brighton|bhafc|brighton and hove albion'],
    [52, 'Crystal Palace', 'palace|cpfc'],
    [63, 'Leeds United', 'leeds|lufc'],
    [65, 'Nottingham Forest', 'forest|nottm forest|nffc'],
    [36, 'Fulham', 'fulham fc'],
    [35, 'Bournemouth', 'afc bournemouth|cherries'],
    [55, 'Brentford'],
    [746, 'Sunderland', 'safc'],
    [64, 'Hull City', 'hull'],
    [57, 'Ipswich Town', 'ipswich'],
    [1346, 'Coventry City', 'coventry'],
  ]],
  ['England', 'championship', [[1837, 'Wrexham', 'wrexham afc|ryan reynolds'], [48, 'West Ham United', 'west ham|whufc|hammers'], [39, 'Wolverhampton Wanderers', 'wolves|wwfc|wolverhampton'], [41, 'Southampton', 'saints'], [44, 'Burnley'], [71, 'Norwich City', 'norwich'], [54, 'Birmingham City', 'birmingham'], [62, 'Sheffield United', 'sheffield utd|sheff utd|blades'], [72, 'Queens Park Rangers', 'qpr'], [60, 'West Bromwich Albion', 'west brom|wba'], [70, 'Middlesbrough', 'boro']]],
  ['Germany', 'bundesliga', [[168, 'Bayer Leverkusen', 'leverkusen'], [173, 'RB Leipzig', 'leipzig'], [169, 'Eintracht Frankfurt', 'frankfurt'], [172, 'VfB Stuttgart', 'stuttgart'], [163, 'Borussia Mönchengladbach', 'gladbach|monchengladbach'], [175, 'Hamburger SV', 'hamburg|hsv'], [174, 'Schalke 04', 'schalke'], [182, 'Union Berlin'], [162, 'Werder Bremen', 'bremen|werder'], [192, '1. FC Köln', 'koln|cologne|fc koln']]],
  ['Italy', 'seriea', [[487, 'Lazio', 'ss lazio'], [499, 'Atalanta'], [502, 'Fiorentina', 'viola'], [500, 'Bologna'], [895, 'Como', 'como 1907']]],
  ['France', 'ligue1', [[81, 'Marseille', 'om|olympique marseille|olympique de marseille'], [80, 'Lyon', 'ol|olympique lyonnais'], [91, 'Monaco', 'as monaco'], [79, 'Lille', 'losc'], [84, 'Nice', 'ogc nice']]],
  ['Netherlands', 'eredivisie', [[194, 'Ajax', 'ajax amsterdam'], [197, 'PSV Eindhoven', 'psv'], [209, 'Feyenoord']]],
  ['Portugal', 'primeira', [[211, 'Benfica', 'slb'], [212, 'FC Porto', 'porto'], [228, 'Sporting CP', 'sporting lisbon|sporting|sporting clube de portugal']]],
  ['Scotland', 'spfl', [[247, 'Celtic', 'glasgow celtic'], [257, 'Rangers', 'glasgow rangers']]],
  ['Turkey', 'superlig', [[645, 'Galatasaray', 'gala'], [611, 'Fenerbahçe', 'fenerbahce|fener'], [549, 'Beşiktaş', 'besiktas']]],
  ['Argentina', 'argprimera', [[451, 'Boca Juniors', 'boca'], [435, 'River Plate', 'river'], [436, 'Racing Club', 'racing'], [453, 'Independiente'], [460, 'San Lorenzo']]],
  ['Brazil', 'brasileirao', [[127, 'Flamengo', 'mengao'], [121, 'Palmeiras', 'verdao'], [131, 'Corinthians', 'timao'], [126, 'São Paulo', 'sao paulo|spfc'], [128, 'Santos', 'santos fc|neymar'], [124, 'Fluminense', 'flu'], [120, 'Botafogo'], [133, 'Vasco da Gama', 'vasco'], [130, 'Grêmio', 'gremio'], [119, 'Internacional'], [135, 'Cruzeiro'], [1062, 'Atlético Mineiro', 'atletico mg|atletico mineiro|galo']]],
  ['Canada', 'canpl', [[3830, 'Forge FC', 'forge'], [2619, 'Cavalry FC', 'cavalry'], [10169, 'Atlético Ottawa', 'atletico ottawa|ottawa'], [2622, 'Pacific FC', 'pacific'], [2621, 'HFX Wanderers', 'halifax'], [20881, 'Vancouver FC'], [2623, 'York United', 'york']]],
]

/** National teams: what they are called here, and what fans type. */
const NATIONS: Row[] = [
  [2384, 'USA', 'usmnt|united states|us men|usa men|team usa|us soccer|us national team|america national team'],
  [16, 'Mexico', 'el tri|mexico national team|seleccion mexicana'],
  [5529, 'Canada', 'canmnt|canada national team|les rouges'],
  [26, 'Argentina', 'albiceleste'],
  [6, 'Brazil', 'brasil|selecao'],
  [10, 'England', 'three lions'],
  [9, 'Spain', 'espana|la roja'],
  [2, 'France', 'les bleus'],
  [27, 'Portugal'],
  [25, 'Germany', 'deutschland'],
  [768, 'Italy', 'italia|azzurri'],
  [1118, 'Netherlands', 'holland|oranje'],
  [8, 'Colombia'],
  [7, 'Uruguay'],
  [12, 'Japan', 'samurai blue'],
  [17, 'South Korea', 'korea|korea republic'],
  [31, 'Morocco', 'atlas lions'],
]

const WOMEN: [country: string, leagueId: LeagueId, rows: Row[]][] = [
  ['USA', 'other', [[1718, 'USA Women', 'uswnt|us women|usa w|united states women|us womens national team|usa womens']]],
  ['USA', 'nwsl', [
    [18450, 'Angel City', 'angel city fc|acfc'],
    [3003, 'Gotham FC', 'gotham|nj ny gotham|ny nj gotham'],
    [16487, 'Kansas City Current', 'kc current|current'],
    [3005, 'Washington Spirit', 'spirit'],
    [3000, 'Orlando Pride', 'pride'],
    [18451, 'San Diego Wave', 'wave'],
    [3001, 'Portland Thorns', 'thorns'],
    [3002, 'Seattle Reign', 'reign|ol reign'],
    [2997, 'Chicago Stars', 'chicago red stars|red stars'],
    [2998, 'Houston Dash', 'dash'],
    [2999, 'North Carolina Courage', 'nc courage|courage'],
    [3004, 'Utah Royals', 'royals'],
    [16488, 'Racing Louisville', 'louisville'],
    [22943, 'Bay FC', 'bay'],
    [27377, 'Boston Legacy', 'legacy'],
    [27378, 'Denver Summit', 'summit'],
  ]],
  ['Mexico', 'other', [[1729, 'Mexico Women', 'mexico femenil|mexico w|el tri femenil']]],
  ['Canada', 'other', [[1717, 'Canada Women', 'canwnt|canada w']]],
  ['England', 'other', [[1721, 'England Women', 'lionesses|england w']]],
  ['Spain', 'other', [[1736, 'Spain Women', 'spain w|espana femenina']]],
  ['Brazil', 'other', [[1726, 'Brazil Women', 'brazil w|brasil feminino']]],
  ['Spain', 'ligaf', [[1918, 'Barcelona Women', 'barca femeni|barcelona femeni|barca women|barcelona w'], [15224, 'Real Madrid Women', 'real madrid femenino|real madrid w'], [1910, 'Atlético Madrid Women', 'atletico madrid femenino|atletico madrid w']]],
  ['England', 'wsl', [
    [1853, 'Chelsea Women', 'chelsea w'],
    [1850, 'Arsenal Women', 'arsenal w'],
    [1854, 'Manchester City Women', 'man city women|manchester city w'],
    [4898, 'Manchester United Women', 'man utd women|man united women|manchester united w'],
    [1847, 'Liverpool Women', 'liverpool w'],
    [4899, 'Tottenham Hotspur Women', 'spurs women|tottenham women|tottenham hotspur w'],
    [14219, 'Aston Villa Women', 'aston villa w'],
    [15406, 'London City Lionesses', 'london city'],
  ]],
  ['Mexico', 'femenil', [[14884, 'Tigres UANL Femenil', 'tigres femenil|tigres w'], [14868, 'América Femenil', 'america femenil|club america femenil'], [14876, 'Chivas Femenil', 'chivas femenil|guadalajara femenil'], [14879, 'Monterrey Femenil', 'rayadas|monterrey femenil'], [14881, 'Pachuca Femenil', 'pachuca femenil']]],
  ['USA', 'wusl', [[24657, 'Brooklyn FC Women', 'brooklyn'], [24658, 'Carolina Ascent', 'ascent'], [24659, 'DC Power', 'dc power'], [24660, 'Dallas Trinity', 'trinity'], [24661, 'Fort Lauderdale United', 'fort lauderdale'], [24664, 'Lexington SC Women', 'lexington'], [25855, 'Sporting JAX Women', 'jacksonville|jax'], [24663, 'Tampa Bay Sun', 'tampa bay']]],
  ['Canada', 'nsl', [[25896, 'AFC Toronto'], [25897, 'Calgary Wild'], [25898, 'Halifax Tides'], [25899, 'Montréal Roses', 'montreal roses'], [25900, 'Ottawa Rapid'], [25901, 'Vancouver Rise']]],
]

function build(): Famous[] {
  const out: Famous[] = []
  const add = (country: string, leagueId: LeagueId, women: boolean, [id, name, also]: Row) =>
    out.push({ id: String(id), name, country, leagueId, also: also ? also.split('|') : [], women, rank: out.length, code: CODES[id] })
  // The three home countries first, then the clubs, then the rest of the world.
  for (const row of NATIONS.slice(0, 3)) add(row[1], 'other', false, row)
  for (const [country, leagueId, rows] of WOMEN.slice(0, 1)) for (const row of rows) add(country, leagueId, true, row)
  for (const [country, leagueId, rows] of MEN) for (const row of rows) add(country, leagueId, false, row)
  for (const row of NATIONS.slice(3)) add(row[1], 'other', false, row)
  for (const [country, leagueId, rows] of WOMEN.slice(1)) for (const row of rows) add(country, leagueId, true, row)
  return out
}

export const FAMOUS: Famous[] = build()
export const FAMOUS_BY_ID: Map<string, Famous> = new Map(FAMOUS.map((f) => [f.id, f]))
