import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronRight, ExternalLink, LineChart as LineIcon, Plus, Search } from 'lucide-react'
import { get, post } from '../lib/api.js'
import { exName, useActiveWorkout, useExercises } from '../lib/hooks.js'
import { ErrorState, Loading, PageHead, PlateDot, errorText, useToast } from '../components/ui.jsx'
import { MUSCLES } from '../components/ExercisePicker.jsx'

const EQUIPMENT = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'kettlebell', 'other']

export function Library () {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const q = useExercises()
  const [search, setSearch] = useState('')
  const [muscle, setMuscle] = useState(null)
  const [equipment, setEquipment] = useState(null)
  const list = useMemo(() => {
    const n = search.trim().toLowerCase()
    return (q.data || []).filter((e) => (!muscle || e.muscleGroup === muscle) && (!equipment || e.equipment === equipment) &&
      (!n || e.name.toLowerCase().includes(n) || (e.nameFr || '').toLowerCase().includes(n)))
      .sort((a, b) => exName(a, L).localeCompare(exName(b, L)))
  }, [q.data, search, muscle, equipment, L])
  return (
    <div className='page'>
      <PageHead title={t('library.title')} />
      <label className='row' style={{ position: 'relative' }}>
        <Search size={18} style={{ position: 'absolute', left: 14 }} aria-hidden />
        <input className='input' style={{ paddingLeft: 42 }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('library.search')} aria-label={t('library.search')} />
      </label>
      <div className='stack' style={{ '--gap': '10px' }}>
        <div className='chips scroll' role='group' aria-label={t('library.muscle')}>
          <button className='chip' aria-pressed={!muscle} onClick={() => setMuscle(null)}>{t('library.all')}</button>
          {MUSCLES.map((m) => <button key={m} className='chip' aria-pressed={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>{t(`muscle.${m}`)}</button>)}
        </div>
        <div className='chips scroll' role='group' aria-label={t('library.equipment')}>
          {EQUIPMENT.map((m) => <button key={m} className='chip' aria-pressed={equipment === m} onClick={() => setEquipment(equipment === m ? null : m)}>{t(`equipment.${m}`)}</button>)}
        </div>
      </div>
      {q.isLoading
        ? <Loading />
        : q.error
          ? <ErrorState error={q.error} onRetry={q.refetch} />
          : (
            <section className='section'>
              <p className='muted small' aria-live='polite'>{t('library.count', { count: list.length })}</p>
              {list.length === 0
                ? <p className='muted'>{t('workout.nothingFound')}</p>
                : (
                  <ul className='list panel tight'>
                    {list.map((e) => (
                      <li key={e.id}>
                        <Link to={`/library/${e.id}`} className='list-row'>
                          <PlateDot muscle={e.muscleGroup} />
                          <span className='grow stack' style={{ '--gap': '2px' }}>
                            <span className='title'>{exName(e, L)}</span>
                            <span className='muted small' style={{ display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{(L === 'fr' && e.descriptionFr) || e.description}</span>
                          </span>
                          <ChevronRight size={18} aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  )}
            </section>
            )}
    </div>
  )
}

const embed = (url) => {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{6,})/)
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null
}

export function ExerciseDetail () {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const active = useActiveWorkout()
  const q = useQuery({ queryKey: ['exercise', id], queryFn: () => get(`/exercises/${id}`) })
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />
  const e = q.data
  const src = embed(e.videoUrl)
  const name = exName(e, L)
  const add = async () => {
    try { qc.setQueryData(['workout', 'active'], await post(`/workouts/${active.data.id}/exercises`, { exerciseId: e.id })); navigate('/workout') } catch (err) { toast(errorText(err, t), 'error') }
  }
  return (
    <div className='page'>
      <PageHead title={name} back='/library' />
      <div className='row wrap' style={{ '--gap': '8px' }}>
        <span className='pill'><PlateDot muscle={e.muscleGroup} /> {t(`muscle.${e.muscleGroup}`)}</span>
        <span className='pill'>{t(`equipment.${e.equipment}`)}</span>
      </div>
      {src
        ? <div className='video'><iframe src={src} title={`${t('library.video')}: ${name}`} loading='lazy' allow='accelerometer; encrypted-media; gyroscope; picture-in-picture' allowFullScreen referrerPolicy='strict-origin-when-cross-origin' /></div>
        : <a className='btn secondary' href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${e.name} exercise form`)}`} target='_blank' rel='noreferrer'><ExternalLink size={16} aria-hidden /> {t('library.watchOnYoutube')}</a>}
      <section className='section'>
        <h2>{t('library.howTo')}</h2>
        <p style={{ maxWidth: '65ch' }}>{(L === 'fr' && e.descriptionFr) || e.description}</p>
      </section>
      <div className='row wrap'>
        {active.data && <button className='btn' onClick={add}><Plus size={18} aria-hidden /> {t('library.addToWorkout')}</button>}
        <Link className='btn secondary' to={`/progress/${e.id}`}><LineIcon size={16} aria-hidden /> {t('progress.chart')}</Link>
      </div>
    </div>
  )
}
