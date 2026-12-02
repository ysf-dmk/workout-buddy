import { useTranslation } from 'react-i18next'
import PropTypes from 'prop-types'

export default function RequestRow ({ requestId, name, direction, busy, onAccept, onDecline, onCancel }) {
  const { t } = useTranslation()

  if (direction === 'incoming') {
    return (
      <li className='list-row' style={{ cursor: 'default', flexWrap: 'wrap' }}>
        <span className='grow title'>{t('buddy.incoming', { name })}</span>
        <span className='row' style={{ '--gap': '8px' }}>
          <button className='btn small' disabled={busy} onClick={() => onAccept(requestId)}>{t('buddy.accept')}</button>
          <button className='btn small ghost' disabled={busy} onClick={() => onDecline(requestId)}>{t('buddy.decline')}</button>
        </span>
      </li>
    )
  }

  return (
    <li className='list-row' style={{ cursor: 'default' }}>
      <span className='grow muted'>{t('buddy.outgoing', { name })}</span>
      <button className='btn small ghost' disabled={busy} onClick={() => onCancel(requestId)}>{t('buddy.cancelRequest')}</button>
    </li>
  )
}

RequestRow.propTypes = {
  requestId: PropTypes.number.isRequired,
  name: PropTypes.string.isRequired,
  direction: PropTypes.oneOf(['incoming', 'outgoing']).isRequired,
  busy: PropTypes.bool.isRequired,
  onAccept: PropTypes.func,
  onDecline: PropTypes.func,
  onCancel: PropTypes.func
}
