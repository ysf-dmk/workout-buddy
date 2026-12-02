import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronRight } from 'lucide-react'
import { fmtDate } from '../lib/dates.js'
import { fmtVolume } from '../lib/units.js'

export default function WorkoutRow ({ workout: w, units }) {
  const { t, i18n } = useTranslation()
  const L = i18n.language

  return (
    <li>
      <Link to={`/history/${w.id}`} className='list-row'>
        <span className='grow stack' style={{ '--gap': '3px' }}>
          <span className='row spread'>
            <span className='title'>{w.name || t('workout.untitled')}</span>
            <span className='muted small'>{fmtDate(w.finishedAt, L)}</span>
          </span>
          <span className='muted small' style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {w.exerciseNames.join(', ')}
          </span>
          <span className='row small' style={{ '--gap': '14px' }}>
            <span>{t('workout.setsCount', { count: w.setCount })}</span>
            <span>{fmtVolume(w.volumeKg, units, L)}</span>
            <span>{t('workout.duration', { count: w.durationMin })}</span>
          </span>
        </span>
        <ChevronRight size={18} aria-hidden />
      </Link>
    </li>
  )
}

WorkoutRow.propTypes = {
  workout: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    name: PropTypes.string,
    finishedAt: PropTypes.string,
    exerciseNames: PropTypes.arrayOf(PropTypes.string).isRequired,
    setCount: PropTypes.number.isRequired,
    volumeKg: PropTypes.number.isRequired,
    durationMin: PropTypes.number
  }).isRequired,
  units: PropTypes.string.isRequired
}
