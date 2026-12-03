import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Bell, ChevronRight, History, Library, MessageCircle, Salad, Settings, Shield } from 'lucide-react'
import { useAuth } from '../auth/AuthContext.jsx'
import { useUnread } from '../hooks/useNotifications.js'
import { PageHead } from '../components/ui.jsx'

export default function More () {
  const { t } = useTranslation()
  const { user } = useAuth()
  const unread = useUnread()
  const items = [
    ['/notifications', Bell, t('nav.notifications'), unread],
    ['/nutrition', Salad, t('nav.nutrition')],
    ['/coach', MessageCircle, t('nav.coach')],
    ['/library', Library, t('nav.library')],
    ['/history', History, t('nav.history')],
    ['/settings', Settings, t('nav.settings')],
    ...(user.role === 'admin' ? [['/admin', Shield, t('nav.admin')]] : [])
  ]
  return (
    <div className='page'>
      <PageHead title={t('nav.more')} />
      <ul className='list panel tight'>
        {items.map(([to, Icon, label, badge]) => (
          <li key={to}>
            <Link to={to} className='list-row'>
              <Icon size={20} aria-hidden /><span className='grow title'>{label}</span>
              {badge ? <span className='badge'>{badge}</span> : null}
              <ChevronRight size={18} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
