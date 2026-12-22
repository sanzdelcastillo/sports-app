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
  /** The color people know the club by, for wherever its crest is not shown. */
  color?: string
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
  // Germany
  163: 'BMG', 173: 'RBL', 169: 'SGE', 192: 'KOE',
  // Canadian Premier League. The data source still calls the first one York United, its name until 2025.
  2623: 'ITO', 27461: 'SUP',
  // Women's national teams
  1718: 'USA', 1729: 'MEX', 1717: 'CAN', 1721: 'ENG', 1736: 'ESP', 1726: 'BRA',
}

/**
 * The color a club or a country is known by: mostly its shirt, or its second color where the shirt is white and the other
 * color says more. Used wherever there is no crest: the discs with "Pictures" off, shared pictures, the widget, lineups.
 */
const COLORS: Record<number, string> = {
  // Countries
  2384: '#0A3161', 16: '#006847', 5529: '#D80621', 26: '#75AADB', 6: '#FFDC02', 10: '#FFFFFF', 9: '#C60B1E', 2: '#002654', 27: '#C8102E',
  25: '#FFFFFF', 768: '#0066BC', 1118: '#F36C21', 8: '#FCD116', 7: '#5CBFEB', 12: '#0B2A8A', 17: '#CD2E3A', 31: '#C1272D',
  // Spain
  541: '#FFFFFF', 529: '#004D98', 530: '#CB3524', 543: '#00954C', 531: '#EE2523', 536: '#D5001C', 533: '#FFE667', 532: '#EE7623', 548: '#0067B1',
  // England
  33: '#DA291C', 40: '#C8102E', 42: '#EF0107', 50: '#6CABDD', 49: '#034694', 47: '#132257', 34: '#241F20', 66: '#670E36', 45: '#003399',
  51: '#0057B8', 52: '#1B458F', 63: '#1D428A', 65: '#DD0000', 36: '#121212', 35: '#DA291C', 55: '#E30613', 746: '#EB172B', 64: '#F5A12D',
  57: '#3A64A3', 1346: '#77BBFF', 1837: '#D71920', 48: '#7A263A', 39: '#FDB913', 41: '#D71920', 44: '#6C1D45', 71: '#FFF200', 54: '#0033A0',
  62: '#EE2737', 72: '#1D5BA4', 60: '#122F67', 70: '#E11B22',
  // MLS
  9568: '#F7B5CD', 1605: '#00245D', 1616: '#121212', 1604: '#6CACE4', 1602: '#ED1E36', 1595: '#5D9741', 1608: '#80000A', 1617: '#00482B',
  1613: '#FFF200', 1599: '#071B2C', 2242: '#FE5000', 1598: '#633492', 16489: '#00B140', 18310: '#1A85C8', 9569: '#ECE83A', 25484: '#1C4FA1',
  20787: '#DD004A', 1607: '#7CCDEF', 1610: '#862633', 1615: '#121212', 1597: '#BF0D3E', 1600: '#FF6B00', 1612: '#8CD2F4', 1609: '#CE0E2D',
  1606: '#B30838', 1596: '#0067B1', 1611: '#91B0D5', 1601: '#B81137', 1603: '#00245E', 1614: '#0033A1',
  // France, Germany, Italy
  85: '#004170', 81: '#2FAEE0', 80: '#14387F', 91: '#E51B22', 79: '#E01E13', 84: '#C8102E', 157: '#DC052D', 165: '#FDE100', 168: '#E32221',
  173: '#DD0741', 169: '#E1000F', 172: '#E32219', 163: '#00924A', 175: '#0A3F86', 174: '#004D9D', 182: '#EB1923', 162: '#1D9053', 192: '#ED1C24',
  496: '#000000', 489: '#FB090B', 505: '#010E80', 492: '#12A0D7', 497: '#8E1F2F', 487: '#87D8F7', 499: '#1E71B8', 502: '#482E92', 500: '#A21C26',
  895: '#1E4C9A',
  // Liga MX
  2287: '#FFDD00', 2278: '#CD1731', 2295: '#00529F', 2286: '#0C2340', 2279: '#F9B233', 2282: '#00285E', 2281: '#DA1A32', 2283: '#B2001F',
  2289: '#00773D', 2292: '#1D3F94', 2285: '#00823C', 2280: '#C8102E', 2288: '#D81E2C', 2290: '#1A2F6B', 2291: '#0A4EA2', 2314: '#D4002A',
  2298: '#77BC1F', 2312: '#8A1538',
  // Saudi Arabia, Netherlands, Portugal, Scotland, Turkey
  2939: '#F9D616', 2932: '#1552A0', 2938: '#F5C400', 2929: '#00703C', 194: '#D2122E', 197: '#ED1C24', 209: '#E2001A', 211: '#D8151D',
  212: '#00428C', 228: '#008057', 247: '#16973B', 257: '#1B458F', 645: '#A90432', 611: '#002D72', 549: '#121212',
  // Argentina, Brazil
  451: '#103F79', 435: '#E2231A', 436: '#5FB6E8', 453: '#D8121D', 460: '#0C2C6A', 127: '#C52613', 121: '#006437', 131: '#121212', 126: '#E30613',
  128: '#121212', 124: '#870A28', 120: '#121212', 133: '#121212', 130: '#0D80BF', 119: '#D3001C', 135: '#003DA5', 1062: '#121212',
  // Canadian Premier League
  3830: '#DC4405', 2619: '#DA291C', 10169: '#C8102E', 2622: '#582C83', 2621: '#41B6E6', 2623: '#1B4F8A',
  // NWSL
  18450: '#202121', 3003: '#9BCDE4', 16487: '#62CBC9', 3005: '#EDE939', 3000: '#633492', 18451: '#21C6D9', 3001: '#971D1F', 3002: '#14347B',
  2997: '#41B6E6', 2998: '#FF6B00', 2999: '#01426A', 3004: '#FDB71A', 16488: '#C5B4E3', 22943: '#051C2C',
}

/** Women's sides that wear the same color as the men's side or the country they belong to. */
const SAME_COLOR: Record<number, number> = {
  1718: 2384, 1729: 16, 1717: 5529, 1721: 10, 1736: 9, 1726: 6, 1918: 529, 15224: 541, 1910: 530, 1853: 49, 1850: 42, 1854: 50, 4898: 33,
  1847: 40, 4899: 47, 14219: 66, 14884: 2279, 14868: 2287, 14876: 2278, 14879: 2282, 14881: 2292,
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
  ['Canada', 'canpl', [[3830, 'Forge FC', 'forge'], [2619, 'Cavalry FC', 'cavalry'], [10169, 'Atlético Ottawa', 'atletico ottawa|ottawa'], [2622, 'Pacific FC', 'pacific'], [2621, 'HFX Wanderers', 'halifax'], [20881, 'Vancouver FC'], [2623, 'Inter Toronto', 'inter toronto fc|york united|york'], [27461, 'Supra du Québec', 'supra|fc supra|quebec']]],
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
    out.push({ id: String(id), name, country, leagueId, also: also ? also.split('|') : [], women, rank: out.length, code: CODES[id], color: COLORS[SAME_COLOR[id] ?? id] })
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
