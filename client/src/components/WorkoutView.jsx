import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/AuthContext.jsx'
import { exName } from '../lib/hooks.js'
import SetRow from './SetRow.jsx'
import { PlateDot } from './ui.jsx'

export default function WorkoutView ({ exercises }) {
  const { t, i18n } = useTranslation()
  const { units } = useAuth()
  const L = i18n.language
  return (
    <div className='stack'>
      {exercises.map((e, idx) => (
        <article key={e.id || idx} className='ex-card'>
          <header style={{ paddingRight: 16 }}><PlateDot muscle={e.muscleGroup} /><h3 className='grow'>{exName(e, L)}</h3><span className='muted small'>{t('workout.setsCount', { count: e.sets.length })}</span></header>
          <table className='set-table'>
            <thead><tr><th scope='col'>{t('common.set')}</th><th scope='col'>{t('workout.weight')}</th><th scope='col'>{t('workout.reps')}</th></tr></thead>
            <tbody>
              {e.sets.map((s, i) => (
                <SetRow key={s.id || i} set={s} index={i} units={units} />
              ))}
            </tbody>
          </table>
        </article>
      ))}
    </div>
  )
}



WorkoutView.propTypes = {
  exercises: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      nameFr: PropTypes.string,
      muscleGroup: PropTypes.string,
      sets: PropTypes.arrayOf(
        PropTypes.shape({
          weightKg: PropTypes.number.isRequired,
          reps: PropTypes.number.isRequired
        })
      ).isRequired
    })
  ).isRequired
}
