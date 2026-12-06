import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Home, BarChart3, Target, User, Plus, ClipboardList,
  Users, MapPin, TrendingUp, Bell, LogOut, Menu, X
} from 'lucide-react'
import Logo from './Logo'
import { useAuth } from '../context/AuthContext'
import api from '../api/client'
import { BloodDropIcon } from './ui'
import MongoStatusBadge from './MongoStatusBadge'

const NAV = {
  donor: [
    { to: '/donor/dashboard', label: 'Dashboard', Icon: BarChart3 },
    { to: '/donor/active-requests', label: 'Active Requests', isDrop: true },
    { to: '/donor/matching-requests', label: 'My Matching', Icon: Target },
    { to: '/donor/profile', label: 'Profile', Icon: User },
  ],
  requester: [
    { to: '/requester/dashboard', label: 'Dashboard', Icon: BarChart3 },
    { to: '/requester/create-request', label: 'Create Request', Icon: Plus },
    { to: '/requester/my-requests', label: 'My Requests', Icon: ClipboardList },
    { to: '/requester/profile', label: 'Profile', Icon: User },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Dashboard', Icon: BarChart3 },
    { to: '/admin/donors', label: 'Donors', Icon: Users },
    { to: '/admin/requests', label: 'Requests', isDrop: true },
    { to: '/admin/locations', label: 'Locations', Icon: MapPin },
    { to: '/admin/analytics', label: 'Analytics', Icon: TrendingUp },
  ],
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [bell, setBell] = useState(0)
  const role = user?.role

  const items = NAV[role] || []

  useEffect(() => {
    if (role !== 'donor' && role !== 'requester') return
    let active = true
    const load = async () => {
      try {
        const { count } = await api('/notifications/unread/count')
        if (active) setBell(count || 0)
      } catch (_) {}
    }
    load()
    const t = setInterval(load, 15000)
    return () => { active = false; clearInterval(t) }
  }, [role, location.pathname])

  const doLogout = () => { logout(); navigate('/login') }
  const notifPath = role === 'requester' ? '/requester/notifications' : '/donor/notifications'

  const renderIcon = (item) => {
    if (item.isDrop) return <BloodDropIcon className="w-4 h-4 text-red-600 shrink-0" />
    const Icon = item.Icon
    return <Icon className="w-4 h-4 shrink-0" />
  }

  return (
    <header className="topnav sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Logo to="/" />

        <nav className="hidden lg:flex items-center gap-1">
          <Link to="/" className="nav-link flex items-center gap-1.5">
            <Home className="w-4 h-4" />
            <span>Home</span>
          </Link>
          {items.map((i) => (
            <Link key={i.to} to={i.to} className={`nav-link ${location.pathname === i.to ? 'active' : ''} flex items-center gap-1.5`}>
              {renderIcon(i)}
              <span className="hidden sm:inline">{i.label}</span>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <MongoStatusBadge />
          {(role === 'donor' || role === 'requester') && (
            <Link
              to={notifPath}
              className="bell-btn relative p-2 rounded-full hover:bg-red-50 text-slate-700 transition-colors"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {bell > 0 && <span className="bell-dot">{bell > 9 ? '9+' : bell}</span>}
            </Link>
          )}
          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
            <Link
              to={role === 'donor' ? '/donor/profile' : role === 'requester' ? '/requester/profile' : '/admin/dashboard'}
              className="w-9 h-9 rounded-full bg-gradient-to-br from-red-500 to-red-700 text-white flex items-center justify-center font-bold text-sm hover:scale-105 transition-transform shadow-sm"
              title="My Profile"
            >
              {(user?.name || 'U').charAt(0).toUpperCase()}
            </Link>
            <button onClick={doLogout} className="btn btn-ghost btn-sm">Logout</button>
          </div>
          <button className="lg:hidden btn btn-ghost btn-sm p-2" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-slate-100 bg-white">
          <div className="px-4 py-3 flex flex-col gap-1">
            <Link to="/" onClick={() => setOpen(false)} className="nav-link flex items-center gap-2">
              <Home className="w-4 h-4" /> Home Screen
            </Link>
            {items.map((i) => (
              <Link key={i.to} to={i.to} onClick={() => setOpen(false)} className={`nav-link ${location.pathname === i.to ? 'active' : ''} flex items-center gap-2`}>
                {renderIcon(i)}
                <span>{i.label}</span>
              </Link>
            ))}
            {(role === 'donor' || role === 'requester') && (
              <Link to={notifPath} onClick={() => setOpen(false)} className="nav-link flex items-center gap-2">
                <Bell className="w-4 h-4" /> Notifications {bell > 0 && `(${bell})`}
              </Link>
            )}
            <button onClick={doLogout} className="nav-link text-left text-red-600 mt-2 flex items-center gap-2">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
