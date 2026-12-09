
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Mic2, History, Plus, Bell, User, Volume2 } from 'lucide-react'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/live', label: 'Live transcription', icon: Mic2 },
  { to: '/text-to-voice', label: 'Text to Voice', icon: Volume2 },
  { to: '/history', label: 'History', icon: History },
]

export default function Layout() {
  const navigate = useNavigate()
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><Mic2 size={20} /></div><span>VoxScript</span></div>
        <nav>
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <button className="new-recording" onClick={() => navigate('/live')}><Plus size={18} /> New recording</button>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div><div className="topbar-title">Workspace</div><div className="topbar-subtitle">Personal transcription</div></div>
          <div className="topbar-actions"><button aria-label="Notifications"><Bell size={19} /></button><div className="avatar"><User size={18} /></div></div>
        </header>
        <section className="content"><Outlet /></section>
      </main>
    </div>
  )
}
