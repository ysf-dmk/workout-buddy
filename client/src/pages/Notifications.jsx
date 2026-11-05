import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CalendarX, Flame, Settings2, UserCheck, UserPlus, Dumbbell } from 'lucide-react'
import { get, post } from '../lib/api.js'
import { fmtDay, relative } from '../lib/dates.js'
import { Empty, ErrorState, Loading, PageHead, Sheet } from '../components/ui.jsx'
import NotificationSettings from '../components/NotificationSettings.jsx'

const ICON = { missed_session: CalendarX, streak_risk: Flame, buddy_workout: Dumbbell, buddy_request: UserPlus, buddy_accepted: UserCheck }
const LINK = { missed_session: '/train', streak_risk: '/train', buddy_workout: '/buddy', buddy_request: '/buddy', buddy_accepted: '/buddy' }

export default function Notifications () {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const qc = useQueryClient()
  const navigate = useNavigate()
  const q = useQuery({ queryKey: ['notifications'], queryFn: () => get('/notifications') })
  const [settings, setSettings] = useState(false)
  const open = async (n) => {
    if (!n.read) { await post(`/notifications/${n.id}/read`).catch(() => {}); qc.invalidateQueries({ queryKey: ['notifications'] }) }
    navigate(LINK[n.type] || '/')
  }
  return (
    <div className='page'>
      <PageHead title={t('notifications.title')}>
        <button className='icon-btn' onClick={() => setSettings(true)} aria-label={t('notifications.settings')}><Settings2 size={20} /></button>
      </PageHead>
      {q.isLoading
        ? <Loading />
        : q.error
          ? <ErrorState error={q.error} onRetry={q.refetch} />
          : q.data.items.length === 0
            ? <div className='panel'><Empty icon={Bell}>{t('notifications.empty')}</Empty></div>
            : (
              <>
                {q.data.unread > 0 && <button className='btn small secondary' style={{ alignSelf: 'flex-start' }} onClick={async () => { await post('/notifications/read-all'); qc.invalidateQueries({ queryKey: ['notifications'] }) }}>{t('notifications.markAll')}</button>}
                <ul className='list panel tight'>
                  {q.data.items.map((n) => {
                    const Icon = ICON[n.type] || Bell
                    const p = { ...n.payload, date: n.payload.date ? fmtDay(n.payload.date, L, { weekday: 'long', day: 'numeric', month: 'long' }) : undefined }
                    return (
                      <li key={n.id}>
                        <button className='list-row' onClick={() => open(n)} style={{ alignItems: 'flex-start' }}>
                          <span className='icon-btn filled' style={{ width: 40, height: 40, flex: 'none' }} aria-hidden><Icon size={18} /></span>
                          <span className='grow stack' style={{ '--gap': '2px' }}>
                            <span style={{ fontWeight: n.read ? 450 : 700 }}>{t(`notifications.${n.type}`, p)}</span>
                            <span className='muted small'>{relative(n.createdAt, L)}</span>
                          </span>
                          {!n.read && <span className='badge' style={{ minWidth: 10, height: 10, padding: 0, marginTop: 6 }} aria-label='unread' />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </>
              )}
      {settings && <Sheet title={t('notifications.settings')} onClose={() => setSettings(false)}><NotificationSettings onSaved={() => setSettings(false)} /></Sheet>}
    </div>
  )
}
