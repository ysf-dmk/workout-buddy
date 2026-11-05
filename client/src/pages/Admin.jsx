import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Search } from 'lucide-react'
import { del, get, post, put } from '../lib/api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { exName, useExercises } from '../lib/hooks.js'
import { fmtDate } from '../lib/dates.js'
import { MUSCLES } from '../components/ExercisePicker.jsx'
import { Confirm, ErrorState, Field, Loading, PageHead, PlateDot, Seg, Sheet, errorText, useToast } from '../components/ui.jsx'

const EQUIPMENT = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'kettlebell', 'band', 'other']

function Users () {
  const { t, i18n } = useTranslation()
  const { user: me } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [confirm, setConfirm] = useState(null)
  const users = useQuery({ queryKey: ['admin', 'users', q], queryFn: () => get(`/admin/users${q ? `?q=${encodeURIComponent(q)}` : ''}`) })
  const act = async (fn) => { try { await fn(); qc.invalidateQueries({ queryKey: ['admin'] }) } catch (err) { toast(errorText(err, t), 'error') } }
  return (
    <section className='section'>
      <label className='row' style={{ position: 'relative' }}>
        <Search size={18} style={{ position: 'absolute', left: 14 }} aria-hidden />
        <input className='input' style={{ paddingLeft: 42 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('admin.search')} aria-label={t('admin.search')} />
      </label>
      {users.isLoading
        ? <Loading />
        : users.error
          ? <ErrorState error={users.error} onRetry={users.refetch} />
          : (
            <ul className='list panel tight'>
              {users.data.map((u) => (
                <li key={u.id} className='list-row' style={{ cursor: 'default', flexWrap: 'wrap' }}>
                  <span className='grow stack' style={{ '--gap': '2px', minWidth: 180 }}>
                    <span className='row' style={{ '--gap': '8px' }}><span className='title'>{u.displayName}</span>{u.role === 'admin' && <span className='pill coral'>{t('admin.admin')}</span>}{u.status === 'suspended' && <span className='pill warn'>{t('admin.suspended')}</span>}</span>
                    <span className='muted small'>{u.email}</span>
                    <span className='muted tiny'>{t('admin.joined', { date: fmtDate(u.createdAt, i18n.language, { day: 'numeric', month: 'short', year: 'numeric' }) })}, {t('admin.workouts', { count: u.workoutCount })}</span>
                  </span>
                  {u.id !== me.id && (
                    <span className='row' style={{ '--gap': '6px' }}>
                      {u.status === 'active'
                        ? <button className='btn small secondary' onClick={() => act(() => post(`/admin/users/${u.id}/suspend`))}>{t('admin.suspend')}</button>
                        : <button className='btn small secondary' onClick={() => act(() => post(`/admin/users/${u.id}/reactivate`))}>{t('admin.reactivate')}</button>}
                      <button className='btn small ghost' onClick={() => setConfirm(u)}>{t('common.delete')}</button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
            )}
      {confirm && <Confirm title={t('admin.deleteUser')} body={t('admin.deleteUserConfirm', { name: confirm.displayName })} confirmLabel={t('common.delete')} onClose={() => setConfirm(null)}
        onConfirm={async () => { await act(() => del(`/admin/users/${confirm.id}`)); setConfirm(null) }} />}
    </section>
  )
}

function ExerciseForm ({ initial, onClose }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const toast = useToast()
  const [f, setF] = useState(() => ({ name: '', nameFr: '', description: '', descriptionFr: '', muscleGroup: 'chest', equipment: 'barbell', videoUrl: '', ...initial }))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [removing, setRemoving] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const err = (k) => error?.details?.find((d) => d.field === k)?.message
  const done = () => { qc.invalidateQueries({ queryKey: ['exercises'] }); onClose() }
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const body = { name: f.name, nameFr: f.nameFr || null, description: f.description, descriptionFr: f.descriptionFr || null, muscleGroup: f.muscleGroup, equipment: f.equipment, videoUrl: f.videoUrl || null }
    try { if (initial?.id) await put(`/exercises/${initial.id}`, body); else await post('/exercises', body); toast(t('settings.saved')); done() } catch (er) { setError(er); setBusy(false) }
  }
  return (
    <Sheet title={initial?.id ? t('admin.editExercise') : t('admin.newExercise')} onClose={onClose}>
      <form className='stack' style={{ '--gap': '14px' }} onSubmit={submit}>
        <Field label={t('admin.name')} error={err('name')}><input className='input' value={f.name} onChange={set('name')} /></Field>
        <Field label={t('admin.nameFr')}><input className='input' value={f.nameFr || ''} onChange={set('nameFr')} /></Field>
        <div className='row'>
          <Field label={t('library.muscle')}><select className='select' value={f.muscleGroup} onChange={set('muscleGroup')}>{MUSCLES.map((m) => <option key={m} value={m}>{t(`muscle.${m}`)}</option>)}</select></Field>
          <Field label={t('library.equipment')}><select className='select' value={f.equipment} onChange={set('equipment')}>{EQUIPMENT.map((m) => <option key={m} value={m}>{t(`equipment.${m}`)}</option>)}</select></Field>
        </div>
        <Field label={t('admin.description')} error={err('description')}><textarea className='textarea' value={f.description} onChange={set('description')} /></Field>
        <Field label={t('admin.descriptionFr')}><textarea className='textarea' value={f.descriptionFr || ''} onChange={set('descriptionFr')} /></Field>
        <Field label={t('admin.videoUrl')} error={err('videoUrl')}><input className='input' value={f.videoUrl || ''} onChange={set('videoUrl')} placeholder='https://www.youtube.com/watch?v=…' /></Field>
        {error && !error.details && <div className='form-error'>{errorText(error, t)}</div>}
        <button className='btn block' disabled={busy}>{t('common.save')}</button>
        {initial?.id && <button type='button' className='btn danger block' onClick={() => setRemoving(true)}>{t('admin.removeExercise')}</button>}
      </form>
      {removing && <Confirm title={t('admin.removeExercise')} body={t('admin.removeConfirm', { name: f.name })} confirmLabel={t('common.remove')} onClose={() => setRemoving(false)}
        onConfirm={async () => { try { await del(`/exercises/${initial.id}`); done() } catch (er) { toast(errorText(er, t), 'error') } }} />}
    </Sheet>
  )
}

function Exercises () {
  const { t, i18n } = useTranslation()
  const q = useExercises()
  const [editing, setEditing] = useState(null)
  return (
    <section className='section'>
      <button className='btn small' style={{ alignSelf: 'flex-start' }} onClick={() => setEditing({})}><Plus size={16} aria-hidden /> {t('admin.newExercise')}</button>
      {q.isLoading
        ? <Loading />
        : (
          <ul className='list panel tight'>
            {(q.data || []).map((e) => (
              <li key={e.id}>
                <button className='list-row' onClick={() => setEditing(e)}>
                  <PlateDot muscle={e.muscleGroup} />
                  <span className='grow title'>{exName(e, i18n.language)}</span>
                  {!e.videoUrl && <span className='pill warn'>video</span>}
                  <Pencil size={16} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          )}
      {editing && <ExerciseForm initial={editing} onClose={() => setEditing(null)} />}
    </section>
  )
}

export default function Admin () {
  const { t } = useTranslation()
  const [tab, setTab] = useState('users')
  const stats = useQuery({ queryKey: ['admin', 'stats'], queryFn: () => get('/admin/stats') })
  return (
    <div className='page'>
      <PageHead title={t('admin.title')} />
      {stats.data && (
        <div className='stat-row'>
          {['users', 'workoutsThisWeek', 'activePairs', 'exercises'].map((k) => <div key={k} className='stat'><b>{stats.data[k]}</b><span>{t(`admin.stats.${k}`)}</span></div>)}
        </div>
      )}
      <Seg label={t('admin.title')} value={tab} onChange={setTab} options={[{ value: 'users', label: t('admin.users') }, { value: 'exercises', label: t('admin.exercises') }]} />
      {tab === 'users' ? <Users /> : <Exercises />}
    </div>
  )
}
