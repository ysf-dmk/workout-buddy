import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PropTypes from 'prop-types'
import { Check, Pencil, Plus, Timer, Trash2, X } from 'lucide-react'
import { useAuth } from '../auth/AuthContext.jsx'
import { exName, useBuddy } from '../lib/hooks.js'
import { fmtNum, fromDisplay, toDisplay, unitLabel } from '../lib/units.js'
import { Confirm, Empty, ErrorState, Field, Loading, PlateDot, Sheet, Stepper, Switch, errorText, useToast } from '../components/ui.jsx'
import ExercisePicker from '../components/ExercisePicker.jsx'
import SetRow from '../components/SetRow.jsx'
import { useActiveWorkout, useActiveWorkoutActions, useWorkoutSets } from '../hooks/useWorkouts.js'
import RestTimer, { useRestTimer } from '../components/RestTimer.jsx'

function Elapsed ({ since }) {
  const [now, tick] = useState(() => Date.now())
  useEffect(() => { const id = setInterval(() => tick(Date.now()), 1000); return () => clearInterval(id) }, [])
  const s = Math.max(0, Math.floor((now - new Date(since)) / 1000))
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

function ExerciseCard ({ workoutId, entry, units, onRest }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const L = i18n.language
  const last = entry.sets[entry.sets.length - 1] || entry.lastTime?.[entry.sets.length] || entry.lastTime?.[0] || (entry.target && { weightKg: entry.target.weightKg, reps: entry.target.reps }) || { weightKg: 0, reps: 10 }
  const [w, setW] = useState(String(toDisplay(last.weightKg, units)))
  const [r, setR] = useState(String(last.reps))
  const { addSet: createSet, editSet, deleteSet, removeExercise, loading: busy } = useWorkoutSets(workoutId)
  const [editing, setEditing] = useState(null)
  const [fresh, setFresh] = useState(null)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const show = (s) => (s.weightKg > 0 ? `${s.reps}×${fmtNum(toDisplay(s.weightKg, units), L)}` : `${s.reps}`)

  const run = async (fn) => {
    try {
      return { ok: true, data: await fn() }
    } catch (err) {
      toast(errorText(err, t), 'error')
      return { ok: false }
    }
  }
  const addSet = async (e) => {
    e.preventDefault()
    const result = await run(() => createSet(entry.id, {
      weightKg: fromDisplay(w, units),
      reps: Math.max(0, Math.round(Number(r) || 0))
    }))
    if (result.ok) {
      setFresh(result.data?.id)
      onRest()
    }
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
              <SetRow key={s.id} set={s} index={i} units={units}
                fresh={fresh === s.id} onEdit={setEditing} disabled={busy} />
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
          onSave={async (v) => { const result = await run(() => editSet(editing.id, v)); if (result.ok) setEditing(null) }}
          onDelete={async () => { const result = await run(() => deleteSet(editing.id)); if (result.ok) setEditing(null) }} />
      )}
      {confirmRemove && (
        <Confirm title={`${t('workout.removeExercise')}?`} body={exName(entry, L)} confirmLabel={t('common.remove')} onClose={() => setConfirmRemove(false)}
          onConfirm={async () => { const result = await run(() => removeExercise(entry.id)); if (result.ok) setConfirmRemove(false) }} />
      )}
    </article>
  )
}

export default function ActiveWorkout () {
  const navigate = useNavigate()
  const { data: w, isLoading, error, refetch } = useActiveWorkout()

  useEffect(() => {
    if (!isLoading && !error && !w) {
      navigate('/train', { replace: true })
    }
  }, [isLoading, error, w, navigate])

  if (isLoading || (!w && !error)) return <Loading />
  if (error) return <ErrorState error={error} onRetry={refetch} />

  return <ActiveWorkoutContent key={w.id} w={w} />
}

function ActiveWorkoutContent ({ w }) {
  const { t } = useTranslation()
  const { units } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const actions = useActiveWorkoutActions(w.id)
  const busy = actions.loading
  const buddy = useBuddy()
  const timer = useRestTimer()
  const [picker, setPicker] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [discard, setDiscard] = useState(false)
  const [rename, setRename] = useState(false)
  const [name, setName] = useState(w.name || '')
  const [shared, setShared] = useState(w.shared)

  const addExercise = async (e) => {
    setPicker(false)
    try { await actions.addExercise(e.id) } catch (err) { toast(errorText(err, t), 'error') }
  }
  const hasSets = w.exercises.some((e) => e.sets.length)
  const finish = async () => {
    try {
      const result = await actions.finishWorkout({
        name,
        previousName: w.name || '',
        shared
      })
      timer.stop()
      try { sessionStorage.setItem('wb_fresh', result.workout.finishedAt && new Intl.DateTimeFormat('en-CA').format(new Date(result.workout.finishedAt))) } catch {}
      navigate(`/history/${w.id}/summary`, { replace: true, state: result })
      actions.clearActiveWorkout()
    } catch (err) {
      toast(errorText(err, t), 'error')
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
        : w.exercises.map((e) => <ExerciseCard key={e.id} workoutId={w.id} entry={e} units={units} onRest={() => timer.start()} />)}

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
          <form className='stack' onSubmit={async (e) => {
            e.preventDefault()
            try {
              await actions.renameWorkout(name)
              setRename(false)
            } catch (err) {
              toast(errorText(err, t), 'error')
            }
          }}>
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
          onConfirm={async () => {
            try {
              await actions.discardWorkout()
              timer.stop()
              navigate('/', { replace: true })
              actions.clearActiveWorkout()
            } catch (err) {
              toast(errorText(err, t), 'error')
            }
          }} />
      )}
    </div>
  )
}


Elapsed.propTypes = {
  since: PropTypes.string.isRequired
}

SetEditor.propTypes = {
  title: PropTypes.string.isRequired,
  initial: PropTypes.shape({
    weightKg: PropTypes.number.isRequired,
    reps: PropTypes.number.isRequired
  }).isRequired,
  units: PropTypes.string.isRequired,
  onSave: PropTypes.func.isRequired,
  onDelete: PropTypes.func,
  onClose: PropTypes.func.isRequired
}

ExerciseCard.propTypes = {
  workoutId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  entry: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    exerciseId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    name: PropTypes.string.isRequired,
    nameFr: PropTypes.string,
    muscleGroup: PropTypes.string,
    sets: PropTypes.arrayOf(PropTypes.object).isRequired,
    lastTime: PropTypes.arrayOf(PropTypes.object),
    target: PropTypes.object
  }).isRequired,
  units: PropTypes.string.isRequired,
  onRest: PropTypes.func.isRequired
}

ActiveWorkoutContent.propTypes = {
  w: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    name: PropTypes.string,
    startedAt: PropTypes.string.isRequired,
    shared: PropTypes.bool.isRequired,
    exercises: PropTypes.arrayOf(PropTypes.object).isRequired
  }).isRequired
}
