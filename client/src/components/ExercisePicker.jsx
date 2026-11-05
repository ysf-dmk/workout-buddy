import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { exName, useExercises } from '../lib/hooks.js'
import { Loading, PlateDot, Sheet } from './ui.jsx'

export const MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'glutes', 'core', 'full_body', 'cardio']

export default function ExercisePicker ({ onPick, onClose, exclude = [] }) {
  const { t, i18n } = useTranslation()
  const { data, isLoading } = useExercises()
  const [q, setQ] = useState('')
  const [muscle, setMuscle] = useState(null)
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (data || []).filter((e) => (!muscle || e.muscleGroup === muscle) &&
      (!needle || e.name.toLowerCase().includes(needle) || (e.nameFr || '').toLowerCase().includes(needle)))
      .sort((a, b) => exName(a, i18n.language).localeCompare(exName(b, i18n.language)))
  }, [data, q, muscle, i18n.language])
  return (
    <Sheet title={t('workout.pickExercise')} onClose={onClose}>
      <div className='stack'>
        <label className='row' style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: 14 }} aria-hidden />
          <input className='input' style={{ paddingLeft: 42 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('workout.searchExercises')} aria-label={t('workout.searchExercises')} />
        </label>
        <div className='chips scroll' style={{ margin: '0 -20px', padding: '0 20px' }}>
          <button className='chip' aria-pressed={!muscle} onClick={() => setMuscle(null)}>{t('library.all')}</button>
          {MUSCLES.map((m) => <button key={m} className='chip' aria-pressed={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>{t(`muscle.${m}`)}</button>)}
        </div>
        {isLoading
          ? <Loading />
          : list.length === 0
            ? <p className='muted center' style={{ padding: 24 }}>{t('workout.nothingFound')}</p>
            : (
              <ul className='list'>
                {list.map((e) => (
                  <li key={e.id}>
                    <button className='list-row' style={{ padding: '12px 4px' }} onClick={() => onPick(e)} disabled={exclude.includes(e.id)}>
                      <PlateDot muscle={e.muscleGroup} />
                      <span className='grow stack' style={{ '--gap': '0' }}>
                        <span className='title'>{exName(e, i18n.language)}</span>
                        <span className='muted small'>{t(`muscle.${e.muscleGroup}`)}, {t(`equipment.${e.equipment}`).toLowerCase()}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              )}
      </div>
    </Sheet>
  )
}
