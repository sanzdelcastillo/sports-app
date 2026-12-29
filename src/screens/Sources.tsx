import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BackLink } from '../components/BackLink'
import type { CameFrom } from '../components/GameCard'
import { Sign } from '../components/Sign'
import { BOOKS } from '../data/rights'
import { currentBook } from '../data/watch'
import { shows } from '../lib/edition'
import { leagueShort } from '../lib/names'
import { formatKickoff, longDay } from '../lib/time'
import { andList, said, t } from '../lib/words'
import { lastChannelTest, type ChannelTest } from '../services/checks'
import { useAppState } from '../stores/AppState'

/** Where everything in the app comes from, and how often its channels turn out to be right. */
export function Sources() {
  const state = useLocation().state as { from?: CameFrom } | null
  const { onboarded } = useAppState()
  const [test, setTest] = useState<ChannelTest | null>(null)
  useEffect(() => {
    let here = true
    void lastChannelTest().then((last) => {
      if (here) setTest(last)
    })
    return () => {
      here = false
    }
  }, [])
  const title = t('Where our data comes from')

  return (
    <div>
      <AppHeader />
      <BackLink from={state?.from ?? (onboarded ? { to: '/settings', name: t('Settings') } : { to: '/', name: 'Pitchside' })} />
      <h1 className="page-title">{title}</h1>

      {test ? (
        <section className="card channel-test" aria-label={t('The weekly test of our channels')}>
          <p className="channel-score">
            <strong>{t('{right} of {asked}', { right: test.right, asked: test.asked })}</strong>
            <span>{t('channels right in the last test, {day}', { day: longDay(formatKickoff(test.at).dateKey) })}</span>
          </p>
          <p className="option-sub">
            {t('Every week we ask the app where the games ahead are on, and compare its answers with what {broadcasters} publish themselves.', { broadcasters: andList([...new Set(test.by.map((row) => row.by))]) })}
          </p>
          <ul className="test-rows">
            {test.by.map((row) => (
              <li key={`${row.country}${row.league}`}>
                <span>{t('{competition} in {place}', { competition: leagueShort(row.league), place: said(BOOKS[row.country].place) })}</span>
                <span>{t('{right} of {asked}', { right: row.right, asked: row.asked })}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <h2 className="date-head">{t('Channels')}</h2>
      <div className="card about">
        <p>
          <strong>{t('United States')}.</strong> {t("The channels ESPN lists for each game, NBC Sports' own schedule for the Premier League, beIN SPORTS' own TV guide, and what Telemundo and TelevisaUnivision announce.")}
        </p>
        <p>
          <strong>{t('Canada')}.</strong> {t("TSN's own schedules, and what the other broadcasters announce.")}
        </p>
        <p>
          <strong>{t('Mexico')}.</strong> {t('What the clubs and broadcasters announce. Each Liga MX club sells its own home games.')}
        </p>
        <p>{t('Who has each competition we read ourselves, last on {day}.', { day: longDay(currentBook().reviewedOn) })}</p>
        {onboarded ? (
          <Link className="text-btn row-link" to="/who-shows-what" state={{ from: { to: '/sources', name: title } }}>
            {t('Who shows what')} <Sign>›</Sign>
          </Link>
        ) : null}
      </div>

      <h2 className="date-head">{t('Games, scores and tables')}</h2>
      <div className="card about">
        <p>{t('Kickoffs, scores, lineups, statistics, injuries, tables and top scorers come from API-Football. A game that moves is moved here within minutes of their list.')}</p>
      </div>

      <h2 className="date-head">{shows.news ? t('News and players') : t('Players')}</h2>
      <div className="card about">
        {shows.news ? <p>{t('Headlines come from BBC Sport and Sky Sports, in Spanish from AS and ESPN Deportes, and in French from La Presse, RDS and RMC Sport. Tap one to read the story on their own site.')}</p> : null}
        <p>{t('Career totals come from Wikipedia, whose readers keep them up to date.')}</p>
      </div>

      <h2 className="date-head">{shows.photos ? t('Crests, pictures and letters') : t('Names and letters')}</h2>
      <div className="card about">
        <p>
          {shows.photos
            ? t('Club crests and player pictures belong to their owners and are shown only to tell teams and players apart. Pitchside is not connected with any league, club or broadcaster.')
            : shows.crests
              ? t('Club names and crests belong to their owners and are shown only to tell teams apart. Pitchside is not connected with any league, club or broadcaster.')
              : t('Club names belong to their owners and are used only to tell teams apart. Pitchside is not connected with any league, club or broadcaster.')}
        </p>
        <p>{t('The letters are Barlow Condensed and IBM Plex, both under the SIL Open Font License.')}</p>
      </div>
    </div>
  )
}
