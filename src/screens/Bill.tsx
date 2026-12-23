import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BackLink } from '../components/BackLink'
import { EmptyState } from '../components/EmptyState'
import { GameCardSkeleton, type CameFrom } from '../components/GameCard'
import { Sign } from '../components/Sign'
import { PRICES, type Price } from '../data/prices'
import { getTeam } from '../data/teams'
import { currentBook, providerOf, servicesHere } from '../data/watch'
import type { DestinationId, Fixture } from '../domain/types'
import { BILL_DAYS, buildBill, type Advice, type BillLine } from '../lib/bill'
import { leagueShort, matchupOf } from '../lib/names'
import { formatKickoff, longDay } from '../lib/time'
import { andList, count, locale, said, t, tn, type Phrase } from '../lib/words'
import { loadAhead } from '../services/ahead'
import { useAppState } from '../stores/AppState'

const nameOf = (id: DestinationId) => said(providerOf(id)?.shortName ?? id)

/** In the money of the country the fan picked, so a plain sign says enough. Cents only where there are any: "$81.96", "$328". */
function money(amount: number): string {
  const { currency } = PRICES[currentBook().country]
  return new Intl.NumberFormat(locale(), { style: 'currency', currency, currencyDisplay: 'narrowSymbol', minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount)
}

/** "Premium plan, $12.99 a month". */
function priceLine(price: Price | undefined): string {
  if (!price) return t('Price varies')
  const blanks = { price: money(price.monthly), plan: price.plan ?? '' }
  return price.plan ? t('{plan}: {price} a month', blanks) : t('{price} a month', blanks)
}

const BADGE: Record<Advice, [Phrase, string]> = {
  keep: ['Worth keeping', 'access-owned'],
  wait: ['Not sure yet', 'ghost'],
  spare: ['Could pause', 'moved'],
  rest: ['Could pause', 'moved'],
}

const dayOf = (f: Fixture) => formatKickoff(f.kickoffUtc).monthDay

function adviceLine(line: BillLine): string {
  const games = line.games.length
  const maybe = line.maybe ? tn(line.maybe, '{n} more could land here once its channel is set.', '{n} more could land here once their channels are set.') : ''
  if (line.advice === 'keep') {
    const lead = line.only === games ? tn(games, '{n} game of yours, and nothing else you have shows it.', '{n} games of yours, and nothing else you have shows them.') : t('{games} of yours, {only} of them only here.', { games: count(games, 'game'), only: line.only })
    return [lead, maybe].filter(Boolean).join(' ')
  }
  if (line.advice === 'wait') {
    const sure = !games ? t('Nothing for certain yet.') : games === 1 ? t('Its one game is on something else of yours too.') : t('Its {n} games are on something else of yours too.', { n: games })
    return `${sure} ${maybe}`
  }
  if (line.advice === 'spare') {
    return games === 1
      ? t('Its one game is on something else of yours too, so next month you could do without it.')
      : t('Its {n} games are on something else of yours too, so next month you could do without it.', { n: games })
  }
  if (line.awaited) return t('Nothing of yours next month, and the next {competition} season is not in the schedule yet. You could pause it until it starts.', { competition: leagueShort(line.awaited) })
  return line.next ? t('Nothing of yours until {day}. You could pause it until then.', { day: dayOf(line.next) }) : t('Nothing of yours in the schedule yet. You could pause it for now.')
}

function Games({ games }: { games: Fixture[] }) {
  return (
    <details className="fold bill-games">
      <summary>{games.length === 1 ? t('See the game') : t('See the {n} games', { n: games.length })}</summary>
      <ul>
        {games.map((f) => {
          const { day, clock } = formatKickoff(f.kickoffUtc)
          return (
            <li key={f.id}>
              <Link to={`/game/${f.id}`} state={{ from: { to: '/bill', name: t('My soccer bill') } }}>
                <span className="bill-when">
                  {day}, {clock}
                </span>
                <span>{matchupOf(getTeam(f.homeTeamId), getTeam(f.awayTeamId))}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </details>
  )
}

/** Which of the fan's apps have something for them next month, what each costs, and which could rest. */
export function Bill() {
  const { follows, subscribed, country, voice } = useAppState()
  const state = useLocation().state as { from?: CameFrom } | null
  const [turn, setTurn] = useState(0)
  const key = `${country}|${follows.join()}`
  const [found, setFound] = useState<{ key: string; games: Fixture[] | null }>({ key: '', games: null })

  useEffect(() => {
    let here = true
    loadAhead(follows, { fresh: turn > 0 })
      .then((games) => {
        if (here) setFound({ key, games })
      })
      .catch(() => {
        if (here) setFound({ key, games: null })
      })
    return () => {
      here = false
    }
    // `key` stands for the follows and the country.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, turn])

  const ready = found.key === key
  // The voice decides which channels count, so a change there means another bill.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const bill = useMemo(() => (ready && found.games ? buildBill(found.games, subscribed, follows) : null), [ready, found, subscribed, follows, voice])
  const has = servicesHere(subscribed).length > 0
  const title = t('My soccer bill')
  const paid = bill ? bill.lines.length - bill.unpriced.length : 0

  return (
    <div>
      <AppHeader />
      <BackLink from={state?.from ?? { to: '/watch', name: t('Apps') }} />
      <h1 className="page-title">{title}</h1>
      <p className="disclaimer">{t('What your apps have for you in the next {n} days, what each one costs, and which you could pause.', { n: BILL_DAYS })}</p>

      {!follows.length ? (
        <EmptyState title={t('Who do you follow?')} body={t('Pick your clubs, countries or whole competitions first. The bill is made from their games.')} actionTo="/clubs" actionLabel={t('Choose teams')} />
      ) : !ready ? (
        <div className="stack" aria-busy="true" aria-label={t('Loading the games…')}>
          <GameCardSkeleton />
          <GameCardSkeleton />
        </div>
      ) : !bill ? (
        <div className="card empty">
          <h2>{t("These games didn't load")}</h2>
          <p>{t('Check your connection and try again.')}</p>
          <button type="button" className="cta" onClick={() => setTurn((n) => n + 1)}>
            {t('Try again')}
          </button>
        </div>
      ) : (
        <>
          <section className="card bill-total" aria-label={title}>
            {paid ? (
              <p className="bill-sum">
                <strong>{money(bill.cost)}</strong>
                <span>
                  {tn(paid, 'a month, for {n} service', 'a month, for {n} services')}
                  {bill.unpriced.length ? ` ${t('and {services}, whose price varies', { services: andList(bill.unpriced.map(nameOf)) })}` : ''}
                </span>
              </p>
            ) : null}
            <p>{bill.games.length ? tn(bill.games.length, 'What you follow has {n} game in those days:', 'What you follow has {n} games in those days:') : t('What you follow has no games in those days.')}</p>
            {bill.games.length ? (
              <ul className="bill-counts">
                {bill.owned ? <li>{t('{n} on what you have', { n: bill.owned })}</li> : null}
                {bill.free ? <li>{t('{n} free', { n: bill.free })}</li> : null}
                {bill.missing ? <li>{tn(bill.missing, '{n} needs another app or channel', '{n} need another app or channel')}</li> : null}
                {bill.pending ? <li>{currentBook().perGame ? t('{n} with the channel not set yet', { n: bill.pending }) : t('{n} on one of two services', { n: bill.pending })}</li> : null}
                {bill.unknown ? <li>{t('{n} not listed yet', { n: bill.unknown })}</li> : null}
              </ul>
            ) : null}
          </section>

          {has ? null : (
            <Link className="card add-apps" to="/watch">
              <span>
                <strong>{t('Tell Pitchside what you pay for')}</strong>
                <span className="option-sub">{t('Then this page says which of them you need next month.')}</span>
              </span>
              <span className="add-apps-go">
                {t('Add my apps')} <Sign>›</Sign>
              </span>
            </Link>
          )}

          {bill.lines.length ? (
            <>
              <h2 className="date-head">{t('What you have')}</h2>
              <div className="stack">
                {bill.lines.map((line) => (
                  <article key={line.id} className="card bill-line">
                    <div className="bill-head">
                      <h3>{nameOf(line.id)}</h3>
                      <span className={`badge ${BADGE[line.advice][1]}`}>{t(BADGE[line.advice][0])}</span>
                    </div>
                    <p className="bill-price">{priceLine(line.price)}</p>
                    <p>{adviceLine(line)}</p>
                    {line.games.length ? <Games games={line.games} /> : null}
                  </article>
                ))}
              </div>
            </>
          ) : null}

          {bill.extras.length ? (
            <>
              <h2 className="date-head">{t('Best value to add')}</h2>
              <div className="card bill-extras">
                {bill.extras.slice(0, 5).map((extra) => (
                  <Link key={extra.id} to={`/on/${extra.id}`} state={{ from: { to: '/bill', name: title } }}>
                    <span>
                      <strong>{nameOf(extra.id)}</strong>
                      <span className="option-sub">{priceLine(extra.price)}</span>
                    </span>
                    <span className="bill-more">{tn(extra.games, '{n} more game', '{n} more games')}</span>
                  </Link>
                ))}
              </div>
            </>
          ) : null}

          {bill.cheapest ? (
            <>
              <h2 className="date-head">{t('The cheapest way to have it all')}</h2>
              <div className="card about">
                <p>
                  <strong>{andList(bill.cheapest.ids.map(nameOf))}</strong>
                </p>
                <p>{bill.cheapest.games === 1
                    ? t('{price} a month, for the one game that costs money.', { price: money(bill.cheapest.cost) })
                    : t('{price} a month, for all {n} games that cost money, whichever channel gets them.', { price: money(bill.cheapest.cost), n: bill.cheapest.games })}</p>
                {bill.unsold.games ? <p>{tn(bill.unsold.games, 'Left out: {n} game on {services}, whose price varies.', 'Left out: {n} games on {services}, whose price varies.', { services: andList(bill.unsold.on.map(nameOf)) })}</p> : null}
              </div>
            </>
          ) : null}

          <p className="lock-note">
            {t('Prices are for the cheapest monthly plan with live soccer, as of {day}. Tax may be added. Check with the service before you change anything.', { day: longDay(PRICES[country].reviewedOn) })}
          </p>
        </>
      )}
    </div>
  )
}
