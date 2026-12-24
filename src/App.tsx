import { useEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { BottomNav } from './components/BottomNav'
import { PreviewStrip } from './components/PreviewStrip'
import { SafetyNet } from './components/SafetyNet'
import { isPreview, shows } from './lib/edition'
import { Bill } from './screens/Bill'
import { Clubs } from './screens/Clubs'
import { Conflicts } from './screens/Conflicts'
import { FreeTime } from './screens/FreeTime'
import { GameDetail } from './screens/GameDetail'
import { MyCalendar } from './screens/MyCalendar'
import { MyWeek } from './screens/MyWeek'
import { News } from './screens/News'
import { OnService } from './screens/OnService'
import { Player } from './screens/Player'
import { Settings } from './screens/Settings'
import { ShareWeek } from './screens/ShareWeek'
import { Sources } from './screens/Sources'
import { Tables } from './screens/Tables'
import { Tonight } from './screens/Tonight'
import { Watch } from './screens/Watch'
import { Welcome } from './screens/Welcome'
import { WhoShows } from './screens/WhoShows'
import { WorldCup } from './screens/WorldCup'
import { onAlertTap } from './native/alerts'
import { onGoalTap } from './native/goals'
import { followLockScreen } from './native/lockScreen'
import { onWidgetTap } from './native/widget'
import { useAppState } from './stores/AppState'

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const { onboarded } = useAppState()

  // A new page starts at its top, and a screen reader starts at its heading instead of wherever the last one ended.
  const arrived = useRef(location.pathname)
  useEffect(() => {
    if (arrived.current === location.pathname) return
    arrived.current = location.pathname
    window.scrollTo(0, 0)
    const heading = document.querySelector<HTMLElement>('.app-shell h1')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
  }, [location.pathname])

  useEffect(() => {
    onAlertTap((fixtureId) => navigate(`/game/${fixtureId}`))
    onGoalTap((fixtureId) => navigate(`/game/${fixtureId}`))
    onWidgetTap((fixtureId) => navigate(`/game/${fixtureId}`))
  }, [navigate])
  useEffect(followLockScreen, [])

  // Shared game links open for anyone, and so does the page that says where our data comes from; the rest waits for the welcome flow.
  const guestOk = location.pathname === '/welcome' || location.pathname === '/sources' || location.pathname.startsWith('/game/')
  if (!onboarded && !guestOk) {
    return <Navigate to="/welcome" replace />
  }

  const inWelcome = location.pathname === '/welcome'
  // Wide screens: the week and the club picker use the full canvas; everything else reads best as one column.
  const wide = location.pathname === '/' || location.pathname === '/clubs'

  return (
    <div className={`app-shell${wide ? ' route-wide' : ' route-narrow'}`}>
      <main>
        {isPreview ? <PreviewStrip /> : null}
        <SafetyNet resetKey={location.pathname}>
          <Routes>
            <Route path="/welcome" element={<Welcome />} />
            <Route path="/" element={<MyWeek />} />
            <Route path="/game/:id" element={<GameDetail />} />
            <Route path="/conflicts" element={<Conflicts />} />
            <Route path="/tonight" element={<Tonight />} />
            <Route path="/two-hours" element={<FreeTime />} />
            <Route path="/on/:id" element={<OnService />} />
            <Route path="/who-shows-what" element={<WhoShows />} />
            <Route path="/bill" element={<Bill />} />
            <Route path="/tables" element={<Tables />} />
            <Route path="/world-cup" element={<WorldCup />} />
            <Route path="/news" element={shows.news ? <News /> : <Navigate to="/" replace />} />
            <Route path="/player/:id" element={<Player key={location.pathname} />} />
            <Route path="/clubs" element={<Clubs />} />
            <Route path="/follows" element={<Navigate to="/clubs" replace />} />
            <Route path="/watch" element={<Watch />} />
            <Route path="/share" element={<ShareWeek />} />
            <Route path="/calendar" element={<MyCalendar />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/sources" element={<Sources />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SafetyNet>
      </main>
      {inWelcome || !onboarded ? null : <BottomNav />}
    </div>
  )
}
