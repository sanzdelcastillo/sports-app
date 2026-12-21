import { NavLink } from 'react-router-dom'
import { SECTIONS } from './nav'

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Primary">
      {SECTIONS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={'end' in item ? item.end : false}
          className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
        >
          <item.icon />
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
