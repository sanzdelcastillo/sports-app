import { Link, NavLink } from 'react-router-dom'
import { t } from '../lib/words'
import { useAppState } from '../stores/AppState'
import { PitchsideMark } from './icons'
import { SECTIONS, SETTINGS } from './nav'

export function AppHeader() {
  const { onboarded } = useAppState()
  return (
    <header className="masthead">
      <Link to="/" className="wordmark" aria-label={t('Pitchside home')}>
        <PitchsideMark size={30} />
        <span className="wm-watch">Pitch</span>
        <span className="wm-plan">side</span>
      </Link>
      {/* Wide screens only (CSS); phones keep the thumb bar. */}
      <nav className="top-nav" aria-label={t('Main menu')}>
        {SECTIONS.map(({ to, label, icon: Icon, ...rest }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `top-nav-item${isActive ? ' active' : ''}`} {...rest}>
            <Icon width={16} height={16} aria-hidden="true" />
            <span>{t(label)}</span>
          </NavLink>
        ))}
      </nav>
      {onboarded ? (
        <NavLink to={SETTINGS.to} className={({ isActive }) => `gear-link${isActive ? ' active' : ''}`} aria-label={t(SETTINGS.label)}>
          <SETTINGS.icon aria-hidden="true" />
        </NavLink>
      ) : null}
    </header>
  )
}
