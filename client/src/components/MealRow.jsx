import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { fmtTime } from '../lib/dates.js'
import { fmtNum } from '../lib/units.js'

// One logged meal with a remove button.
export default function MealRow ({ meal, onRemove }) {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  return (
    <li className='row' style={{ padding: '10px 8px 10px 18px' }}>
      <span className='grow stack' style={{ '--gap': '0' }}>
        <span className='title'>{meal.foodName}</span>
        <span className='muted small'>{fmtTime(meal.eatenAt, L)}, {fmtNum(meal.quantityG, L, 0)} g</span>
      </span>
      <span className='num' style={{ fontWeight: 700 }}>{meal.calories} <span className='muted small'>{t('common.kcal')}</span></span>
      <button className='icon-btn' onClick={() => onRemove(meal.id)} aria-label={`${t('common.remove')} ${meal.foodName}`}><X size={18} /></button>
    </li>
  )
}

MealRow.propTypes = {
  meal: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
    foodName: PropTypes.string.isRequired,
    eatenAt: PropTypes.oneOfType([PropTypes.string, PropTypes.number, PropTypes.object]),
    quantityG: PropTypes.number,
    calories: PropTypes.number
  }).isRequired,
  onRemove: PropTypes.func.isRequired
}
