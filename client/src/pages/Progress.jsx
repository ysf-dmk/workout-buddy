import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronRight, LineChart as LineIcon, TriangleAlert, Trophy } from 'lucide-react'
import { useProgress, useExerciseProgress } from '../hooks/useProgress.js'
import { useSuggestions } from '../hooks/useSuggestions.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { exName } from '../lib/hooks.js'
import SuggestionCard from '../components/SuggestionCard.jsx'
import { fmtDate, relative } from '../lib/dates.js'
import { fmtNum, toDisplay, unitLabel } from '../lib/units.js'
import { LineChart } from '../components/charts.jsx'
import { Empty, ErrorState, Loading, PageHead, PlateDot, Seg } from '../components/ui.jsx'

export function Progress () {
  const { t, i18n } = useTranslation()
  const { units } = useAuth()
  const L = i18n.language
  const q = useProgress()
  const suggestions = useSuggestions()
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />
  const list = q.data
  const records = [...list].filter((e) => e.record && e.record.weightKg > 0).sort((a, b) => new Date(b.record.date) - new Date(a.record.date)).slice(0, 6)
  return (
    <div className='page'>
      <PageHead title={t('progress.title')} />
      {suggestions.isLoading && <Loading />}
      {suggestions.error && (
        <ErrorState
          error={suggestions.error}
          onRetry={suggestions.refetch}
        />
      )}
      {list.length === 0
        ? <div className='panel'><Empty icon={LineIcon} action={<Link to='/train' className='btn'>{t('today.startWorkout')}</Link>}>{t('progress.empty')}</Empty></div>
        : (
          <>
            {suggestions.data?.length > 0 && (
              <section className='section' aria-labelledby='sugg'>
                <h2 id='sugg'>{t('today.suggestions')}</h2>
                {suggestions.data.map((x) => <SuggestionCard key={x.id} s={x} />)}
              </section>
            )}
            {records.length > 0 && (
              <section className='section' aria-labelledby='rec'>
                <h2 id='rec'>{t('progress.records')}</h2>
                <div className='stat-row' style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
                  {records.map((e) => (
                    <Link key={e.exerciseId} to={`/progress/${e.exerciseId}`} className='stat' style={{ textDecoration: 'none', color: 'inherit' }}>
                      <span className='row small' style={{ '--gap': '6px' }}><PlateDot muscle={e.muscleGroup} />{exName(e, L)}</span>
                      <b>{fmtNum(toDisplay(e.record.weightKg, units), L)} <small style={{ fontSize: '.8rem' }}>{unitLabel(units)}</small> × {e.record.reps}</b>
                      <span>{fmtDate(e.record.date, L, { day: 'numeric', month: 'short' })}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
            <section className='section' aria-labelledby='ex'>
              <h2 id='ex'>{t('progress.exercises')}</h2>
              <ul className='list panel tight'>
                {list.map((e) => (
                  <li key={e.exerciseId}>
                    <Link to={`/progress/${e.exerciseId}`} className='list-row'>
                      <PlateDot muscle={e.muscleGroup} />
                      <span className='grow stack' style={{ '--gap': '2px' }}>
                        <span className='title'>{exName(e, L)}</span>
                        <span className='muted small'>{t('progress.sessions', { count: e.sessions })}, {t('progress.last', { when: relative(e.lastDone, L) })}</span>
                      </span>
                      {e.plateau.plateaued && <span className='pill warn'><TriangleAlert size={14} aria-hidden /> {t('progress.plateau')}</span>}
                      <ChevronRight size={18} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </>
          )}
    </div>
  )
}

export function ExerciseProgress () {
  const { exerciseId } = useParams()
  const { t, i18n } = useTranslation()
  const { units } = useAuth()
  const L = i18n.language
  const [metric, setMetric] = useState('topWeightKg')
  const q = useExerciseProgress(exerciseId)
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />
  const d = q.data
  const points = d.series.map((s) => ({ x: s.date, y: toDisplay(s[metric], units) }))
  const u = unitLabel(units)
  return (
    <div className='page'>
      <PageHead title={exName(d, L)} back='/progress' />
      {d.plateau.plateaued && (
        <div className='panel row' style={{ background: '#fff8e1', borderColor: '#f3dd8c' }} role='status'>
          <TriangleAlert size={20} color='#7a5a00' aria-hidden />
          <p className='grow small'><b>{t('progress.plateauLong', { count: d.plateau.sessionsWithoutProgress })}.</b> {t('today.plateauHint', { count: d.plateau.sessionsWithoutProgress })}</p>
        </div>
      )}
      {d.series.length === 0
        ? <div className='panel'><Empty icon={LineIcon} action={<Link className='btn secondary' to={`/library/${d.exerciseId}`}>{t('library.howTo')}</Link>}>{t('progress.noData')}</Empty></div>
        : (
          <>
            <div className='stat-row'>
              {d.record && <div className='stat'><span className='row' style={{ '--gap': '6px' }}><Trophy size={14} aria-hidden /> {t('progress.best')}</span><b>{fmtNum(toDisplay(d.record.weightKg, units), L)} {u} × {d.record.reps}</b></div>}
              {d.record?.estimatedOneRepMaxKg > 0 && <div className='stat'><span>{t('progress.e1rm')}</span><b>{fmtNum(toDisplay(d.record.estimatedOneRepMaxKg, units), L)} {u}</b></div>}
              {d.target && <div className='stat'><span>{t('progress.currentTarget')}</span><b>{d.target.sets}×{d.target.reps}{d.target.weightKg > 0 ? ` @ ${fmtNum(toDisplay(d.target.weightKg, units), L)}` : ''}</b></div>}
            </div>
            <section className='panel stack' aria-labelledby='chart'>
              <div className='row spread wrap'>
                <h2 id='chart'>{t('progress.chart')}</h2>
                <Seg label={t('progress.chart')} value={metric} onChange={setMetric} options={['topWeightKg', 'estimatedOneRepMaxKg', 'volumeKg'].map((m) => ({ value: m, label: t(`progress.metric.${m}`) }))} />
              </div>
              <LineChart points={points} format={(v) => fmtNum(v, L, 0)} formatX={(x) => fmtDate(x, L, { day: 'numeric', month: 'short' })}
                target={metric === 'topWeightKg' && d.target?.weightKg > 0 ? toDisplay(d.target.weightKg, units) : null} />
            </section>
            <ul className='list panel tight'>
              {[...d.series].reverse().map((s) => (
                <li key={s.workoutId}>
                  <Link to={`/history/${s.workoutId}`} className='list-row'>
                    <span className='grow'>{fmtDate(s.date, L)}</span>
                    <span className='num'>{fmtNum(toDisplay(s.topWeightKg, units), L)} {u} × {s.topReps}</span>
                    <ChevronRight size={18} aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </>
          )}
    </div>
  )
}
