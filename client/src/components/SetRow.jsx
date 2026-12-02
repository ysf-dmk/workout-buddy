import PropTypes from 'prop-types'
import { Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { fmtNum, toDisplay, unitLabel } from '../lib/units.js'

export default function SetRow ({ set, index, units, fresh = false, onEdit, disabled = false }) {
  const { t, i18n } = useTranslation()

  return (
    <tr className={fresh ? 'fresh' : ''}>
      <td className='n'>{index + 1}</td>
      <td>
        {fmtNum(toDisplay(set.weightKg, units), i18n.language)}
        {' '}<span className='muted small'>{unitLabel(units)}</span>
      </td>
      <td>{set.reps}</td>
      {onEdit && (
        <td style={{ width: 52, padding: '2px 8px' }}>
          <button
            className='icon-btn'
            disabled={disabled}
            onClick={() => onEdit(set)}
            aria-label={`${t('workout.editSet')} ${index + 1}`}
          >
            <Pencil size={16} />
          </button>
        </td>
      )}
    </tr>
  )
}

SetRow.propTypes = {
  set: PropTypes.shape({
    weightKg: PropTypes.number.isRequired,
    reps: PropTypes.number.isRequired
  }).isRequired,
  index: PropTypes.number.isRequired,
  units: PropTypes.string.isRequired,
  fresh: PropTypes.bool,
  disabled: PropTypes.bool,
  onEdit: PropTypes.func
}
