import { useState } from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Search } from 'lucide-react'
import { del, post, put } from '../lib/api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { exName, useExercises } from '../lib/hooks.js'
import useAdmin from '../hooks/useAdmin.js'
import UserRow from '../components/UserRow.jsx'
import { MUSCLES } from '../components/ExercisePicker.jsx'
import { Confirm, ErrorState, Field, Loading, PageHead, PlateDot, Seg, Sheet, errorText, useToast } from '../components/ui.jsx'

const EQUIPMENT = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'kettlebell', 'band', 'other']

function Users ({ admin, q, setQ }) {
  const { t } = useTranslation()
  const { user: me } = useAuth()
  const toast = useToast()
  const [confirm, setConfirm] = useState(null)
  const { users, action } = admin
  const act = async (id, operation) => { try { await action.mutateAsync({ id, operation }); return true } catch (err) { toast(errorText(err, t), 'error'); return false } }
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
                <UserRow key={u.id} user={u} isSelf={u.id === me.id} pending={action.isPending} onAction={(operation) => act(u.id, operation)} onDelete={() => setConfirm(u)} />
              ))}
            </ul>
            )}
      {confirm && <Confirm title={t('admin.deleteUser')} body={t('admin.deleteUserConfirm', { name: confirm.displayName })} confirmLabel={t('common.delete')} onClose={() => setConfirm(null)}
        onConfirm={async () => { if (!action.isPending && await act(confirm.id, 'delete')) setConfirm(null) }} />}
    </section>
  )
}

Users.propTypes = { admin: PropTypes.shape({ users: PropTypes.object.isRequired, action: PropTypes.object.isRequired }).isRequired, q: PropTypes.string.isRequired, setQ: PropTypes.func.isRequired }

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

ExerciseForm.propTypes = { initial: PropTypes.shape({ id: PropTypes.number, name: PropTypes.string, nameFr: PropTypes.string, description: PropTypes.string, descriptionFr: PropTypes.string, muscleGroup: PropTypes.string, equipment: PropTypes.string, videoUrl: PropTypes.string }), onClose: PropTypes.func.isRequired }

function Exercises () {
  const { t, i18n } = useTranslation()
  const q = useExercises()
  const [editing, setEditing] = useState(null)
  return (
    <section className='section'>
      <button className='btn small' style={{ alignSelf: 'flex-start' }} onClick={() => setEditing({})}><Plus size={16} aria-hidden /> {t('admin.newExercise')}</button>
      {q.isLoading
        ? <Loading />
        : q.error
          ? <ErrorState error={q.error} onRetry={q.refetch} />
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
  const [q, setQ] = useState('')
  const admin = useAdmin(q)
  const { stats } = admin
  return (
    <div className='page'>
      <PageHead title={t('admin.title')} />
      {stats.isLoading && <Loading />}
      {stats.error && <ErrorState error={stats.error} onRetry={stats.refetch} />}
      {stats.data && (
        <div className='stat-row'>
          {['users', 'workoutsThisWeek', 'activePairs', 'exercises'].map((k) => <div key={k} className='stat'><b>{stats.data[k]}</b><span>{t(`admin.stats.${k}`)}</span></div>)}
        </div>
      )}
      <Seg label={t('admin.title')} value={tab} onChange={setTab} options={[{ value: 'users', label: t('admin.users') }, { value: 'exercises', label: t('admin.exercises') }]} />
      {tab === 'users' ? <Users admin={admin} q={q} setQ={setQ} /> : <Exercises />}
    </div>
  )
}
