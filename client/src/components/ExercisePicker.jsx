import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import PropTypes from 'prop-types'
import { useFilteredExercises } from '../hooks/useExercises.js'
import ExerciseRow from './ExerciseRow.jsx'
import { ErrorState, Loading, Sheet } from './ui.jsx'

export const MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'glutes', 'core', 'full_body', 'cardio']

export default function ExercisePicker ({ onPick, onClose, exclude = [] }) {
  const { t, i18n } = useTranslation()
  const [search, setSearch] = useState('')
  const [muscle, setMuscle] = useState(null)
  const { list, isLoading, error, refetch } = useFilteredExercises({ search, muscle, language: i18n.language })
  return (
    <Sheet title={t('workout.pickExercise')} onClose={onClose}>
      <div className='stack'>
        <label className='row' style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: 14 }} aria-hidden />
          <input className='input' style={{ paddingLeft: 42 }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('workout.searchExercises')} aria-label={t('workout.searchExercises')} />
        </label>
        <div className='chips scroll' style={{ margin: '0 -20px', padding: '0 20px' }}>
          <button className='chip' aria-pressed={!muscle} onClick={() => setMuscle(null)}>{t('library.all')}</button>
          {MUSCLES.map((m) => <button key={m} className='chip' aria-pressed={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>{t(`muscle.${m}`)}</button>)}
        </div>
        {isLoading
          ? <Loading />
          : error
            ? <ErrorState error={error} onRetry={refetch} />
            : list.length === 0
              ? <p className='muted center' style={{ padding: 24 }}>{t('workout.nothingFound')}</p>
              : (
                <ul className='list'>
                  {list.map((exercise) => (
                    <ExerciseRow key={exercise.id} exercise={exercise} variant='picker' onPick={onPick} disabled={exclude.includes(exercise.id)} />
                  ))}
                </ul>
                )}
      </div>
    </Sheet>
  )
}

ExercisePicker.propTypes = {
  onPick: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  exclude: PropTypes.arrayOf(PropTypes.number)
}
