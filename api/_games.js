/* Game rows as the data source sends them, cut down to what the app reads. Shared by every address that deals in games. */

/** Only the fields the app reads, in the source's own shape. */
export function trim(row) {
  const f = row?.fixture ?? {}
  const side = (t) => ({ id: t?.id, name: t?.name, logo: t?.logo })
  return {
    fixture: { id: f.id, date: f.date, venue: { name: f.venue?.name ?? null }, status: { short: f.status?.short, elapsed: f.status?.elapsed ?? null, extra: f.status?.extra ?? null } },
    league: { id: row?.league?.id, name: row?.league?.name, country: row?.league?.country, season: row?.league?.season, round: row?.league?.round },
    teams: { home: side(row?.teams?.home), away: side(row?.teams?.away) },
    goals: { home: row?.goals?.home ?? null, away: row?.goals?.away ?? null },
  }
}

// A list is read once per copy of the function, not once per fan.
const read = new WeakMap()
export function rowsOf(reply) {
  let rows = read.get(reply)
  if (!rows) {
    rows = (JSON.parse(reply.body).response ?? []).filter((r) => r?.fixture?.id && r.league?.id && r.teams?.home?.id && r.teams?.away?.id).map(trim)
    read.set(reply, rows)
  }
  return rows
}

/** The games of `rows` that involve one of the clubs or belong to one of the competitions. */
export function pick(rows, teams, leagues) {
  return rows.filter((r) => leagues.has(r.league.id) || teams.has(r.teams.home.id) || teams.has(r.teams.away.id))
}
