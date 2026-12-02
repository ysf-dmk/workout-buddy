import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { Bell, CalendarX, Flame, UserCheck, UserPlus, Dumbbell, Trash2 } from 'lucide-react'
import { fmtDay, relative } from '../lib/dates.js'

const ICON = { missed_session: CalendarX, streak_risk: Flame, buddy_workout: Dumbbell, buddy_request: UserPlus, buddy_accepted: UserCheck }

export default function NotificationItem ({ notification: n, onOpen, onDelete, pending }) {
  const { t, i18n } = useTranslation()
  const Icon = ICON[n.type] || Bell
  const p = { ...n.payload, date: n.payload.date ? fmtDay(n.payload.date, i18n.language, { weekday: 'long', day: 'numeric', month: 'long' }) : undefined }
  return <li className='row'>
    <button className='list-row grow' disabled={pending} onClick={onOpen} style={{ alignItems: 'flex-start' }}>
      <span className='icon-btn filled' style={{ width: 40, height: 40, flex: 'none' }} aria-hidden><Icon size={18} /></span>
      <span className='grow stack' style={{ '--gap': '2px' }}><span style={{ fontWeight: n.read ? 450 : 700 }}>{t(`notifications.${n.type}`, p)}</span><span className='muted small'>{relative(n.createdAt, i18n.language)}</span></span>
      {!n.read && <span className='badge' style={{ minWidth: 10, height: 10, padding: 0, marginTop: 6 }} aria-label='unread' />}
    </button>
    <button className='icon-btn' disabled={pending} onClick={onDelete} aria-label={t('common.delete')}><Trash2 size={18} /></button>
  </li>
}

NotificationItem.propTypes = {
  notification: PropTypes.shape({ id: PropTypes.number.isRequired, type: PropTypes.string.isRequired, payload: PropTypes.shape({ date: PropTypes.string }), read: PropTypes.bool.isRequired, createdAt: PropTypes.string.isRequired }).isRequired,
  onOpen: PropTypes.func.isRequired, onDelete: PropTypes.func.isRequired, pending: PropTypes.bool.isRequired
}
