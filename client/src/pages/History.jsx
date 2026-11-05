import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronRight, Dumbbell, Lock, Trophy, TrendingUp, Users } from 'lucide-react'
import { del, get, post } from '../lib/api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { exName } from '../lib/hooks.js'
import { fmtDate, fmtTime } from '../lib/dates.js'
import { fmtNum, fmtVolume, toDisplay, unitLabel } from '../lib/units.js'
import { Confirm, Empty, ErrorState, Field, Loading, PageHead, Sheet, errorText, useToast } from '../components/ui.jsx'
import WorkoutView from '../components/WorkoutView.jsx'

export function History () {
  const { t, i18n } = useTranslation()
  const { units } = useAuth()
  const L = i18n.language
  const q = useQuery({ queryKey: ['workouts'], queryFn: () => get('/workouts?limit=100') })
  return (
    <div className='page'>
      <PageHead title={t('history.title')} back='/train' />
      {q.isLoading
        ? <Loading />
        : q.error
          ? <ErrorState error={q.error} onRetry={q.refetch} />
          : q.data.length === 0
            ? <div className='panel'><Empty icon={Dumbbell}>{t('history.empty')}</Empty></div>
            : (
              <ul className='list panel tight'>
                {q.data.map((w) => (
                  <li key={w.id}>
                    <Link to={`/history/${w.id}`} className='list-row'>
                      <span className='grow stack' style={{ '--gap': '3px' }}>
                        <span className='row spread'><span className='title'>{w.name || t('workout.untitled')}</span><span className='muted small'>{fmtDate(w.finishedAt, L)}</span></span>
                        <span className='muted small' style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{w.exerciseNames.join(', ')}</span>
                        <span className='row small' style={{ '--gap': '14px' }}>
                          <span>{t('workout.setsCount', { count: w.setCount })}</span>
                          <span>{fmtVolume(w.volumeKg, units, L)}</span>
                          <span>{t('workout.duration', { count: w.durationMin })}</span>
                        </span>
                      </span>
                      <ChevronRight size={18} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
              )}
    </div>
  )
}

function SaveTemplate ({ workout, onClose }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const [name, setName] = useState(workout.name || '')
  const [busy, setBusy] = useState(false)
  return (
    <Sheet title={t('workout.saveTemplate')} onClose={onClose}>
      <form className='stack' style={{ '--gap': '16px' }} onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        try { await post(`/templates/from-workout/${workout.id}`, { name: name.trim() }); qc.invalidateQueries({ queryKey: ['templates'] }); toast(t('workout.templateSaved')); onClose() } catch (err) { toast(errorText(err, t), 'error'); setBusy(false) }
      }}>
        <Field label={t('train.templateName')}><input className='input' value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></Field>
        <button className='btn block' disabled={busy || !name.trim()}>{t('common.save')}</button>
      </form>
    </Sheet>
  )
}

function Header ({ w }) {
  const { t, i18n } = useTranslation()
  const { units } = useAuth()
  const L = i18n.language
  return (
    <>
      <p className='muted'>{fmtDate(w.finishedAt || w.startedAt, L, { weekday: 'long', day: 'numeric', month: 'long' })}, {fmtTime(w.startedAt, L)}</p>
      <div className='stat-row'>
        <div className='stat'><b>{w.durationMin ?? '–'}</b><span>min</span></div>
        <div className='stat'><b>{w.setCount}</b><span>{t('common.sets')}</span></div>
        <div className='stat'><b>{fmtVolume(w.volumeKg, units, L)}</b><span>{t('progress.metric.volumeKg')}</span></div>
      </div>
    </>
  )
}

export function WorkoutDetail () {
  const { id } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['workout', id], queryFn: () => get(`/workouts/${id}`) })
  const [tpl, setTpl] = useState(false)
  const [confirm, setConfirm] = useState(false)
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />
  const w = q.data
  return (
    <div className='page'>
      <PageHead title={w.name || t('workout.untitled')} back='/history' />
      <Header w={w} />
      <span className='pill' style={{ alignSelf: 'flex-start' }}>{w.shared ? <><Users size={14} aria-hidden /> {t('history.shared')}</> : <><Lock size={14} aria-hidden /> {t('history.private')}</>}</span>
      <WorkoutView exercises={w.exercises} />
      <div className='row wrap'>
        <button className='btn secondary' onClick={() => setTpl(true)}>{t('workout.saveTemplate')}</button>
        <button className='btn ghost' onClick={() => setConfirm(true)}>{t('common.delete')}</button>
      </div>
      {tpl && <SaveTemplate workout={w} onClose={() => setTpl(false)} />}
      {confirm && <Confirm title={t('history.deleteConfirm')} confirmLabel={t('common.delete')} onClose={() => setConfirm(false)}
        onConfirm={async () => { await del(`/workouts/${w.id}`); qc.invalidateQueries(); navigate('/history', { replace: true }) }} />}
    </div>
  )
}

export function WorkoutSummary () {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const { units } = useAuth()
  const L = i18n.language
  const { state } = useLocation()
  const q = useQuery({ queryKey: ['workout', id], queryFn: () => get(`/workouts/${id}`), enabled: !state })
  const [tpl, setTpl] = useState(false)
  const w = state?.workout || q.data
  if (!w) return q.error ? <ErrorState error={q.error} /> : <Loading />
  const records = state?.newRecords || []
  const suggestions = state?.suggestions || []
  return (
    <div className='page'>
      <div className='stack' style={{ '--gap': '6px' }}>
        <span className='pill good' style={{ alignSelf: 'flex-start' }}>{t('workout.summary')}</span>
        <h1>{w.name || t('workout.untitled')}</h1>
      </div>
      <Header w={w} />
      {records.length > 0 && (
        <section className='panel stack' style={{ borderColor: 'var(--coral)' }} aria-labelledby='prs'>
          <h2 id='prs' className='row' style={{ '--gap': '8px' }}><Trophy size={20} color='#b4380f' aria-hidden /> {records.length > 1 ? t('workout.newRecords') : t('workout.newRecord')}</h2>
          <ul className='list'>
            {records.map((r) => (
              <li key={r.exerciseId} className='row spread' style={{ padding: '10px 0' }}>
                <b>{exName(r, L)}</b>
                <span className='num'>{fmtNum(toDisplay(r.weightKg, units), L)} {unitLabel(units)} × {r.reps} <span className='muted small'>({fmtNum(toDisplay(r.previous.weightKg, units), L)} × {r.previous.reps})</span></span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {suggestions.length > 0 && (
        <Link to='/' className='panel row' style={{ textDecoration: 'none', color: 'inherit' }}>
          <TrendingUp size={20} color='#1f9d68' aria-hidden />
          <span className='grow'><b>{t('today.suggestions')}</b>: {suggestions.map((s) => exName(s, L)).join(', ')}</span>
          <ChevronRight size={18} aria-hidden />
        </Link>
      )}
      <WorkoutView exercises={w.exercises} />
      <div className='stack' style={{ '--gap': '10px' }}>
        <Link to='/' className='btn block'>{t('workout.backHome')}</Link>
        <button className='btn secondary block' onClick={() => setTpl(true)}>{t('workout.saveTemplate')}</button>
      </div>
      {tpl && <SaveTemplate workout={w} onClose={() => setTpl(false)} />}
    </div>
  )
}
