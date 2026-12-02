import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Bell, Settings2 } from 'lucide-react'
import { Empty, ErrorState, Loading, PageHead, Sheet, errorText, useToast } from '../components/ui.jsx'
import NotificationSettings from '../components/NotificationSettings.jsx'
import NotificationItem from '../components/NotificationItem.jsx'
import useNotifications from '../hooks/useNotifications.js'

const LINK = { missed_session: '/train', streak_risk: '/train', buddy_workout: '/buddy', buddy_request: '/buddy', buddy_accepted: '/buddy' }

export default function Notifications () {
  const { t } = useTranslation()
  const toast = useToast()
  const navigate = useNavigate()
  const { list: q, action } = useNotifications()
  const [settings, setSettings] = useState(false)
  const act = async (operation, id) => { try { await action.mutateAsync({ operation, id }); return true } catch (err) { toast(errorText(err, t), 'error'); return false } }
  const open = async (n) => {
    if (!n.read && !await act('read', n.id)) return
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
                {q.data.unread > 0 && <button className='btn small secondary' disabled={action.isPending} style={{ alignSelf: 'flex-start' }} onClick={() => act('read-all')}>{t('notifications.markAll')}</button>}
                <ul className='list panel tight'>
                  {q.data.items.map((n) => <NotificationItem key={n.id} notification={n} pending={action.isPending} onOpen={() => open(n)} onDelete={() => act('delete', n.id)} />)}
                </ul>
              </>
              )}
      {settings && <Sheet title={t('notifications.settings')} onClose={() => setSettings(false)}><NotificationSettings onSaved={() => setSettings(false)} /></Sheet>}
    </div>
  )
}
