import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Check, Pencil, Plus, Timer, Trash2, X } from 'lucide-react'
import { del, post, put } from '../lib/api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { exName, useActiveWorkout, useBuddy } from '../lib/hooks.js'
import { fmtNum, fromDisplay, toDisplay, unitLabel } from '../lib/units.js'
import { Confirm, Empty, ErrorState, Field, Loading, PlateDot, Sheet, Stepper, Switch, errorText, useToast } from '../components/ui.jsx'
import ExercisePicker from '../components/ExercisePicker.jsx'
import RestTimer, { useRestTimer } from '../components/RestTimer.jsx'

function Elapsed ({ since }) {
  const [, tick] = useState(0)
  useEffect(() => { const id = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(id) }, [])
  const s = Math.max(0, Math.floor((Date.now() - new Date(since)) / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return <span className='num'>{h ? `${h}:${String(m).padStart(2, '0')}` : m}:{String(s % 60).padStart(2, '0')}</span>
}

function SetEditor ({ title, initial, units, onSave, onDelete, onClose }) {
  const { t } = useTranslation()
  const [w, setW] = useState(String(toDisplay(initial.weightKg, units)))
  const [r, setR] = useState(String(initial.reps))
  return (
    <Sheet title={title} onClose={onClose}>
      <form className='stack' style={{ '--gap': '18px' }} onSubmit={(e) => { e.preventDefault(); onSave({ weightKg: fromDisplay(w, units), reps: Math.max(0, Math.round(Number(r) || 0)) }) }}>
        <div className='row'>
          <label className='field grow'><span>{t('workout.weight')} ({unitLabel(units)})</span><Stepper value={w} onChange={setW} step={units === 'imperial' ? 5 : 2.5} label={t('workout.weight')} /></label>
          <label className='field grow'><span>{t('workout.reps')}</span><Stepper value={r} onChange={setR} inputMode='numeric' label={t('workout.reps')} /></label>
        </div>
        <button className='btn block'>{t('common.save')}</button>
        {onDelete && <button type='button' className='btn danger block' onClick={onDelete}><Trash2 size={16} aria-hidden /> {t('common.delete')}</button>}
      </form>
    </Sheet>
  )
}

function ExerciseCard ({ workoutId, entry, units, onChanged, onRest }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const L = i18n.language
  const last = entry.sets[entry.sets.length - 1] || entry.lastTime?.[entry.sets.length] || entry.lastTime?.[0] || (entry.target && { weightKg: entry.target.weightKg, reps: entry.target.reps }) || { weightKg: 0, reps: 10 }
  const [w, setW] = useState(String(toDisplay(last.weightKg, units)))
  const [r, setR] = useState(String(last.reps))
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(null)
  const [fresh, setFresh] = useState(null)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const show = (s) => (s.weightKg > 0 ? `${s.reps}×${fmtNum(toDisplay(s.weightKg, units), L)}` : `${s.reps}`)

  const run = async (fn) => {
    setBusy(true)
    try { const res = await fn(); await onChanged(); return res } catch (err) { toast(errorText(err, t), 'error') } finally { setBusy(false) }
  }
  const addSet = async (e) => {
    e.preventDefault()
    const created = await run(() => post(`/workouts/${workoutId}/exercises/${entry.id}/sets`, { weightKg: fromDisplay(w, units), reps: Math.max(0, Math.round(Number(r) || 0)) }))
    if (created) { setFresh(created.id); onRest() }
  }
  return (
    <article className='ex-card' aria-label={exName(entry, L)}>
      <header>
        <PlateDot muscle={entry.muscleGroup} />
        <h3 className='grow'><Link to={`/library/${entry.exerciseId}`} style={{ color: 'inherit', textDecoration: 'none' }}>{exName(entry, L)}</Link></h3>
        <button className='icon-btn' onClick={() => setConfirmRemove(true)} aria-label={`${t('workout.removeExercise')}: ${exName(entry, L)}`}><X size={18} /></button>
      </header>
      {(entry.lastTime || entry.target) && (
        <div className='hints'>
          {entry.lastTime && <span className='pill'>{t('workout.lastTime')}: {entry.lastTime.map(show).join(', ')}</span>}
          {entry.target && <span className='pill coral'>{t('workout.target')}: {entry.target.sets}×{entry.target.reps}{entry.target.weightKg > 0 ? ` @ ${fmtNum(toDisplay(entry.target.weightKg, units), L)} ${unitLabel(units)}` : ''}</span>}
        </div>
      )}
      {entry.sets.length > 0 && (
        <table className='set-table'>
          <thead><tr><th scope='col'>{t('common.set')}</th><th scope='col'>{t('workout.weight')}</th><th scope='col'>{t('workout.reps')}</th><th><span className='sr-only'>{t('common.edit')}</span></th></tr></thead>
          <tbody>
            {entry.sets.map((s, i) => (
              <tr key={s.id} className={fresh === s.id ? 'fresh' : ''}>
                <td className='n'>{i + 1}</td>
                <td>{fmtNum(toDisplay(s.weightKg, units), L)} <span className='muted small'>{unitLabel(units)}</span></td>
                <td>{s.reps}</td>
                <td style={{ width: 52, padding: '2px 8px' }}><button className='icon-btn' onClick={() => setEditing(s)} aria-label={`${t('workout.editSet')} ${i + 1}`}><Pencil size={16} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <form className='set-entry' onSubmit={addSet}>
        <label>{t('workout.weight')} ({unitLabel(units)})<Stepper value={w} onChange={setW} step={units === 'imperial' ? 5 : 2.5} label={`${t('workout.weight')} ${exName(entry, L)}`} /></label>
        <label>{t('workout.reps')}<Stepper value={r} onChange={setR} inputMode='numeric' label={`${t('workout.reps')} ${exName(entry, L)}`} /></label>
        <button className='btn' style={{ width: 52, padding: 0 }} disabled={busy} aria-label={`${t('workout.addSet')}: ${exName(entry, L)}`}><Check size={22} /></button>
      </form>
      {editing && (
        <SetEditor title={t('workout.editSet')} initial={editing} units={units} onClose={() => setEditing(null)}
          onSave={async (v) => { await run(() => put(`/workouts/${workoutId}/sets/${editing.id}`, v)); setEditing(null) }}
          onDelete={async () => { await run(() => del(`/workouts/${workoutId}/sets/${editing.id}`)); setEditing(null) }} />
      )}
      {confirmRemove && (
        <Confirm title={`${t('workout.removeExercise')}?`} body={exName(entry, L)} confirmLabel={t('common.remove')} onClose={() => setConfirmRemove(false)}
          onConfirm={async () => { await run(() => del(`/workouts/${workoutId}/exercises/${entry.id}`)); setConfirmRemove(false) }} />
      )}
    </article>
  )
}

export default function ActiveWorkout () {
  const { t } = useTranslation()
  const { units } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const toast = useToast()
  const { data: w, isLoading, error, refetch } = useActiveWorkout()
  const buddy = useBuddy()
  const timer = useRestTimer()
  const [picker, setPicker] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [discard, setDiscard] = useState(false)
  const [rename, setRename] = useState(false)
  const [name, setName] = useState('')
  const [shared, setShared] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => { if (w) { setName(w.name || ''); setShared(w.shared) } }, [w?.id])
  useEffect(() => { if (!isLoading && !error && !w) navigate('/train', { replace: true }) }, [isLoading, error, w, navigate])
  if (isLoading || (!w && !error)) return <Loading />
  if (error) return <ErrorState error={error} onRetry={refetch} />

  const changed = () => refetch()
  const addExercise = async (e) => {
    setPicker(false)
    try { qc.setQueryData(['workout', 'active'], await post(`/workouts/${w.id}/exercises`, { exerciseId: e.id })) } catch (err) { toast(errorText(err, t), 'error') }
  }
  const hasSets = w.exercises.some((e) => e.sets.length)
  const finish = async () => {
    setBusy(true)
    try {
      if (name !== (w.name || '')) await put(`/workouts/${w.id}`, { name: name.trim() || null })
      const result = await post(`/workouts/${w.id}/finish`, { shared })
      timer.stop()
      try { sessionStorage.setItem('wb_fresh', result.workout.finishedAt && new Intl.DateTimeFormat('en-CA').format(new Date(result.workout.finishedAt))) } catch {}
      qc.removeQueries({ queryKey: ['workout', 'active'] })
      qc.invalidateQueries()
      navigate(`/history/${w.id}/summary`, { replace: true, state: result })
    } catch (err) {
      toast(errorText(err, t), 'error')
      setBusy(false)
    }
  }

  return (
    <div className='page'>
      <div className='page-head'>
        <div className='grow stack' style={{ '--gap': '2px' }}>
          <button className='row' style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', '--gap': '8px' }} onClick={() => setRename(true)}>
            <h1 style={{ fontSize: '1.6rem' }}>{w.name || t('workout.untitled')}</h1><Pencil size={16} aria-label={t('common.rename')} />
          </button>
          <span className='muted small'>{t('workout.elapsed')} <Elapsed since={w.startedAt} /></span>
        </div>
        <button className='icon-btn' onClick={() => timer.start()} aria-label={t('workout.restTimer')}><Timer size={20} /></button>
        <button className='icon-btn' onClick={() => setDiscard(true)} aria-label={t('workout.discard')}><Trash2 size={20} /></button>
      </div>

      {w.exercises.length === 0
        ? <div className='panel'><Empty icon={Plus} action={<button className='btn' onClick={() => setPicker(true)}>{t('workout.addExercise')}</button>}><b style={{ color: 'var(--ink)' }}>{t('workout.emptyTitle')}</b><br />{t('workout.emptyHint')}</Empty></div>
        : w.exercises.map((e) => <ExerciseCard key={e.id} workoutId={w.id} entry={e} units={units} onChanged={changed} onRest={() => timer.start()} />)}

      <div className='workout-bar'>
        <div className='inner'>
          <button className='btn secondary' onClick={() => setPicker(true)}><Plus size={18} aria-hidden /> <span>{t('workout.addExercise')}</span></button>
          <button className='btn grow' onClick={() => setFinishing(true)} disabled={!hasSets}>{t('workout.finish')}</button>
        </div>
      </div>

      <RestTimer timer={timer} />
      {picker && <ExercisePicker onPick={addExercise} onClose={() => setPicker(false)} />}
      {rename && (
        <Sheet title={t('common.rename')} onClose={() => setRename(false)}>
          <form className='stack' onSubmit={async (e) => { e.preventDefault(); await put(`/workouts/${w.id}`, { name: name.trim() || null }); await refetch(); setRename(false) }}>
            <Field label={t('workout.nameLabel')}><input className='input' value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={t('workout.untitled')} /></Field>
            <button className='btn block'>{t('common.save')}</button>
          </form>
        </Sheet>
      )}
      {finishing && (
        <Sheet title={t('workout.finishTitle')} onClose={() => setFinishing(false)}>
          <div className='stack' style={{ '--gap': '18px' }}>
            <Field label={t('workout.nameLabel')}><input className='input' value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={t('workout.untitled')} /></Field>
            {buddy.data && <Switch checked={shared} onChange={setShared} label={t('workout.shareWithBuddy')} hint={buddy.data.buddy.displayName} />}
            <button className='btn block' onClick={finish} disabled={busy}>{busy ? t('workout.finishing') : t('workout.finish')}</button>
          </div>
        </Sheet>
      )}
      {discard && (
        <Confirm title={t('workout.discard')} body={t('workout.discardConfirm')} confirmLabel={t('workout.discard')} busy={busy} onClose={() => setDiscard(false)}
          onConfirm={async () => { setBusy(true); await del(`/workouts/${w.id}`); timer.stop(); qc.setQueryData(['workout', 'active'], null); navigate('/', { replace: true }) }} />
      )}
    </div>
  )
}
