import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { fmtDate } from '../lib/dates.js'

export default function UserRow ({ user, isSelf, pending, onAction, onDelete }) {
  const { t, i18n } = useTranslation()
  return (
    <li className='list-row' style={{ cursor: 'default', flexWrap: 'wrap' }}>
      <span className='grow stack' style={{ '--gap': '2px', minWidth: 180 }}>
        <span className='row' style={{ '--gap': '8px' }}><span className='title'>{user.displayName}</span>{user.role === 'admin' && <span className='pill coral'>{t('admin.admin')}</span>}{user.status === 'suspended' && <span className='pill warn'>{t('admin.suspended')}</span>}</span>
        <span className='muted small'>{user.email}</span>
        <span className='muted tiny'>{t('admin.joined', { date: fmtDate(user.createdAt, i18n.language, { day: 'numeric', month: 'short', year: 'numeric' }) })}, {t('admin.workouts', { count: user.workoutCount })}</span>
      </span>
      {!isSelf && <span className='row' style={{ '--gap': '6px' }}>
        <button className='btn small secondary' disabled={pending} onClick={() => onAction(user.status === 'active' ? 'suspend' : 'reactivate')}>{t(user.status === 'active' ? 'admin.suspend' : 'admin.reactivate')}</button>
        <button className='btn small ghost' disabled={pending} onClick={onDelete}>{t('common.delete')}</button>
      </span>}
    </li>
  )
}

UserRow.propTypes = {
  user: PropTypes.shape({ id: PropTypes.number.isRequired, displayName: PropTypes.string, email: PropTypes.string, role: PropTypes.string, status: PropTypes.string, createdAt: PropTypes.string, workoutCount: PropTypes.number }).isRequired,
  isSelf: PropTypes.bool.isRequired, pending: PropTypes.bool.isRequired, onAction: PropTypes.func.isRequired, onDelete: PropTypes.func.isRequired
}
