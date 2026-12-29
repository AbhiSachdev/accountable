import { Briefcase, Building2, LayoutDashboard, SquareKanban, Users } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import DarkModeSwitch from './DarkModeSwitch'
import styles from './Layout.module.css'

const sections = [
  { to: '/', name: 'Dashboard', Icon: LayoutDashboard },
  { to: '/organizations', name: 'Organizations', Icon: Building2 },
  { to: '/contacts', name: 'Contacts', Icon: Users },
  { to: '/deals', name: 'Deals', Icon: Briefcase },
  { to: '/pipeline', name: 'Pipeline', Icon: SquareKanban },
]

export default function Layout() {
  return (
    <div className={styles.screen}>
      <aside className={styles.side}>
        <div className={styles.brand}>
          <span className={styles.mark} aria-hidden="true">
            <i style={{ width: 22, background: 'var(--sea)' }} />
            <i style={{ width: 16, background: 'var(--marigold)' }} />
            <i style={{ width: 10, background: 'var(--coral)' }} />
          </span>
          Accountable
        </div>
        <nav className={styles.nav}>
          {sections.map(({ to, name, Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? styles.on : undefined)}>
              <Icon size={19} aria-hidden="true" />
              {name}
            </NavLink>
          ))}
        </nav>
        <DarkModeSwitch />
      </aside>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  )
}
