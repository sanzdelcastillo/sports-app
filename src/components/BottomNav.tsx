import { NavLink } from 'react-router-dom'
import { t } from '../lib/words'
import { SECTIONS } from './nav'

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label={t('Main menu')}>
      {SECTIONS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={'end' in item ? item.end : false}
          className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
        >
          <item.icon />
          {t(item.label)}
        </NavLink>
      ))}
    </nav>
  )
}
