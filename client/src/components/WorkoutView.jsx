import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/AuthContext.jsx'
import { exName } from '../lib/hooks.js'
import { fmtNum, toDisplay, unitLabel } from '../lib/units.js'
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
                <tr key={s.id || i}><td className='n'>{i + 1}</td><td>{fmtNum(toDisplay(s.weightKg, units), L)} <span className='muted small'>{unitLabel(units)}</span></td><td>{s.reps}</td></tr>
              ))}
            </tbody>
          </table>
        </article>
      ))}
    </div>
  )
}
