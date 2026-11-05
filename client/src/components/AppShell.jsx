import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { Bell, CalendarCheck, Dumbbell, LineChart, Menu, MessageCircle, Salad, Settings, Shield, Users, Library } from 'lucide-react'
import { get } from '../lib/api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Logo from './Logo.jsx'

export function useUnread () {
  const { data } = useQuery({ queryKey: ['notifications'], queryFn: () => get('/notifications'), refetchInterval: 60000 })
  return data?.unread || 0
}

export default function AppShell () {
  const { t } = useTranslation()
  const { user } = useAuth()
  const unread = useUnread()
  const location = useLocation()
  const focus = location.pathname === '/workout'
  const tabs = [
    { to: '/', icon: CalendarCheck, label: t('nav.today'), end: true },
    { to: '/train', icon: Dumbbell, label: t('nav.train') },
    { to: '/progress', icon: LineChart, label: t('nav.progress') },
    { to: '/buddy', icon: Users, label: t('nav.buddy') },
    { to: '/more', icon: Menu, label: t('nav.more'), badge: unread }
  ]
  const rail = [
    ...tabs.slice(0, 4),
    { to: '/nutrition', icon: Salad, label: t('nav.nutrition') },
    { to: '/library', icon: Library, label: t('nav.library') },
    { to: '/coach', icon: MessageCircle, label: t('nav.coach') },
    { to: '/notifications', icon: Bell, label: t('nav.notifications'), badge: unread },
    { to: '/settings', icon: Settings, label: t('nav.settings') },
    ...(user?.role === 'admin' ? [{ to: '/admin', icon: Shield, label: t('nav.admin') }] : [])
  ]
  return (
    <div className='app'>
      <nav className='rail' aria-label='Main'>
        <Link to='/' className='brand'><Logo /> {t('app.name')}</Link>
        {rail.map(({ to, icon: Icon, label, end, badge }) => (
          <NavLink key={to} to={to} end={end}>
            <Icon size={20} aria-hidden /> <span className='grow'>{label}</span>{badge ? <span className='badge'>{badge}</span> : null}
          </NavLink>
        ))}
      </nav>
      <main className={`main ${focus ? 'focus' : ''}`}>
        <Outlet />
      </main>
      {!focus && (
        <nav className='tabbar' aria-label='Main'>
          {tabs.map(({ to, icon: Icon, label, end, badge }) => (
            <NavLink key={to} to={to} end={end}>
              <Icon size={22} aria-hidden />
              {label}
              {badge ? <span className='badge' aria-label={`${badge} ${t('nav.notifications')}`}>{badge}</span> : null}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}
