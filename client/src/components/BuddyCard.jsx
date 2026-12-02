import { useTranslation } from 'react-i18next'
import { UserPlus } from 'lucide-react'
import PropTypes from 'prop-types'

export default function BuddyCard ({ candidate, onSend, busy }) {
  const { t } = useTranslation()
  const { userId, displayName, goal, experience, percent, matches, requestPending } = candidate
  return (
    <article className='panel stack' style={{ '--gap': '12px' }}>
      <div className='row'>
        <div className='grow stack' style={{ '--gap': '2px' }}>
          <h3>{displayName}</h3>
          <span className='muted small'>{t(`goal.${goal}`)}, {t(`level.${experience}`).toLowerCase()}</span>
        </div>
        <span className='pill coral num'>{t('buddy.match', { percent })}</span>
      </div>
      <div className='row wrap' style={{ '--gap': '6px' }}>
        {matches.sameGoal && <span className='pill'>{t('buddy.sameGoal')}</span>}
        {matches.sameLevel && <span className='pill'>{t('buddy.sameLevel')}</span>}
        {matches.sameGym && <span className='pill'>{t('buddy.sameGym')}</span>}
        {matches.sharedDays > 0 && <span className='pill'>{t('buddy.sharedDays', { count: matches.sharedDays })}</span>}
      </div>
      {requestPending
        ? <span className='muted small'>{t('buddy.sent')}</span>
        : <button className='btn small secondary' style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={() => onSend(userId)}><UserPlus size={16} aria-hidden /> {t('buddy.send')}</button>}
    </article>
  )
}

BuddyCard.propTypes = {
  candidate: PropTypes.shape({
    userId: PropTypes.number.isRequired,
    displayName: PropTypes.string.isRequired,
    goal: PropTypes.string.isRequired,
    experience: PropTypes.string.isRequired,
    percent: PropTypes.number.isRequired,
    requestPending: PropTypes.bool.isRequired,
    matches: PropTypes.shape({
      sameGoal: PropTypes.bool.isRequired,
      sameLevel: PropTypes.bool.isRequired,
      sameGym: PropTypes.bool.isRequired,
      sharedDays: PropTypes.number.isRequired
    }).isRequired
  }).isRequired,
  onSend: PropTypes.func.isRequired,
  busy: PropTypes.bool.isRequired
}
