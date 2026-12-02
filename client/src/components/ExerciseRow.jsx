import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronRight } from 'lucide-react'
import PropTypes from 'prop-types'
import { exName } from '../hooks/useExercises.js'
import { PlateDot } from './ui.jsx'

export default function ExerciseRow ({ exercise, variant, onPick, disabled = false }) {
  const { t, i18n } = useTranslation()
  const language = i18n.language
  const name = exName(exercise, language)
  const dot = <PlateDot muscle={exercise.muscleGroup} />

  if (variant === 'picker') {
    return (
      <li>
        <button className='list-row' style={{ padding: '12px 4px' }} onClick={() => onPick(exercise)} disabled={disabled}>
          {dot}
          <span className='grow stack' style={{ '--gap': '0' }}>
            <span className='title'>{name}</span>
            <span className='muted small'>{t(`muscle.${exercise.muscleGroup}`)}, {t(`equipment.${exercise.equipment}`).toLowerCase()}</span>
          </span>
        </button>
      </li>
    )
  }

  return (
    <li>
      <Link to={`/library/${exercise.id}`} className='list-row'>
        {dot}
        <span className='grow stack' style={{ '--gap': '2px' }}>
          <span className='title'>{name}</span>
          <span className='muted small' style={{ display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{(language === 'fr' && exercise.descriptionFr) || exercise.description}</span>
        </span>
        <ChevronRight size={18} aria-hidden />
      </Link>
    </li>
  )
}

ExerciseRow.propTypes = {
  exercise: PropTypes.shape({
    id: PropTypes.number.isRequired,
    name: PropTypes.string.isRequired,
    nameFr: PropTypes.string,
    description: PropTypes.string.isRequired,
    descriptionFr: PropTypes.string,
    muscleGroup: PropTypes.string.isRequired,
    equipment: PropTypes.string.isRequired
  }).isRequired,
  variant: PropTypes.oneOf(['library', 'picker']).isRequired,
  onPick: PropTypes.func,
  disabled: PropTypes.bool
}
