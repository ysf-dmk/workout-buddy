import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronRight, Flame, UserPlus, Users } from 'lucide-react'
import { del, get, post, put } from '../lib/api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useBuddy } from '../lib/hooks.js'
import { fmtDate } from '../lib/dates.js'
import { fmtVolume } from '../lib/units.js'
import { Confirm, Empty, ErrorState, Loading, PageHead, errorText, useToast } from '../components/ui.jsx'
import WorkoutView from '../components/WorkoutView.jsx'

function useAct () {
  const qc = useQueryClient()
  const toast = useToast()
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const run = async (fn, msg) => {
    setBusy(true)
    try { await fn(); if (msg) toast(msg); await qc.invalidateQueries({ queryKey: ['buddy'] }) } catch (err) { toast(errorText(err, t), 'error') } finally { setBusy(false) }
  }
  return [run, busy]
}

function Current ({ data }) {
  const { t, i18n } = useTranslation()
  const { units } = useAuth()
  const L = i18n.language
  const [run, busy] = useAct()
  const [ending, setEnding] = useState(false)
  const b = data.buddy
  return (
    <>
      <section className='section' aria-labelledby='buddy'>
        <header><h2 id='buddy'>{b.displayName}</h2><span className='muted small'>{t('buddy.since', { date: fmtDate(data.since, L, { day: 'numeric', month: 'long' }) })}</span></header>
        <p className='muted'>{t(`goal.${b.goal}`)}, {t(`level.${b.experience}`).toLowerCase()}</p>
        <div className='compare'>
          <div className='stat'><span className='row' style={{ '--gap': '6px' }}><Flame size={16} aria-hidden /> {t('buddy.yourStreak')}</span><b className='num'>{data.myStreak}</b></div>
          <div className='stat'><span className='row' style={{ '--gap': '6px' }}><Flame size={16} aria-hidden /> {b.displayName}</span><b className='num'>{b.streak}</b></div>
        </div>
      </section>
      <section className='section' aria-labelledby='shared'>
        <h2 id='shared'>{t('buddy.sharedWorkouts')}</h2>
        {data.sharedWorkouts.length === 0
          ? <div className='panel'><Empty>{t('buddy.noShared', { name: b.displayName })}</Empty></div>
          : (
            <ul className='list panel tight'>
              {data.sharedWorkouts.map((w) => (
                <li key={w.id}>
                  <Link to={`/buddy/workouts/${w.id}`} className='list-row'>
                    <span className='grow stack' style={{ '--gap': '2px' }}>
                      <span className='row spread'><span className='title'>{w.name || t('workout.untitled')}</span><span className='muted small'>{fmtDate(w.finishedAt, L)}</span></span>
                      <span className='muted small'>{w.exerciseNames.join(', ')}</span>
                      <span className='small'>{t('workout.setsCount', { count: w.setCount })}, {fmtVolume(w.volumeKg, units, L)}</span>
                    </span>
                    <ChevronRight size={18} aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
            )}
      </section>
      <button className='btn danger' style={{ alignSelf: 'flex-start' }} onClick={() => setEnding(true)}>{t('buddy.end')}</button>
      {ending && <Confirm title={t('buddy.end')} body={t('buddy.endConfirm', { name: b.displayName })} confirmLabel={t('buddy.end')} busy={busy} onClose={() => setEnding(false)}
        onConfirm={() => run(() => del('/buddies/current'), t('buddy.ended')).then(() => setEnding(false))} />}
    </>
  )
}

function Finder () {
  const { t } = useTranslation()
  const [run, busy] = useAct()
  const candidates = useQuery({ queryKey: ['buddy', 'candidates'], queryFn: () => get('/buddies/candidates') })
  const requests = useQuery({ queryKey: ['buddy', 'requests'], queryFn: () => get('/buddies/requests') })
  const r = requests.data || { incoming: [], outgoing: [] }
  return (
    <>
      {(r.incoming.length > 0 || r.outgoing.length > 0) && (
        <section className='section' aria-labelledby='req'>
          <h2 id='req'>{t('buddy.requests')}</h2>
          <ul className='list panel tight'>
            {r.incoming.map((x) => (
              <li key={x.id} className='list-row' style={{ cursor: 'default', flexWrap: 'wrap' }}>
                <span className='grow title'>{t('buddy.incoming', { name: x.fromName })}</span>
                <span className='row' style={{ '--gap': '8px' }}>
                  <button className='btn small' disabled={busy} onClick={() => run(() => post(`/buddies/requests/${x.id}/accept`))}>{t('buddy.accept')}</button>
                  <button className='btn small ghost' disabled={busy} onClick={() => run(() => post(`/buddies/requests/${x.id}/decline`))}>{t('buddy.decline')}</button>
                </span>
              </li>
            ))}
            {r.outgoing.map((x) => (
              <li key={x.id} className='list-row' style={{ cursor: 'default' }}>
                <span className='grow muted'>{t('buddy.outgoing', { name: x.toName })}</span>
                <button className='btn small ghost' disabled={busy} onClick={() => run(() => del(`/buddies/requests/${x.id}`))}>{t('buddy.cancelRequest')}</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className='section' aria-labelledby='cand'>
        <h2 id='cand'>{t('buddy.candidates')}</h2>
        {candidates.isLoading
          ? <Loading />
          : candidates.error
            ? <ErrorState error={candidates.error} onRetry={candidates.refetch} />
            : candidates.data.length === 0
              ? <div className='panel'><Empty icon={Users}>{t('buddy.noCandidates')}</Empty></div>
              : candidates.data.map((c) => (
                <article key={c.userId} className='panel stack' style={{ '--gap': '12px' }}>
                  <div className='row'>
                    <div className='grow stack' style={{ '--gap': '2px' }}>
                      <h3>{c.displayName}</h3>
                      <span className='muted small'>{t(`goal.${c.goal}`)}, {t(`level.${c.experience}`).toLowerCase()}</span>
                    </div>
                    <span className='pill coral num'>{t('buddy.match', { percent: c.percent })}</span>
                  </div>
                  <div className='row wrap' style={{ '--gap': '6px' }}>
                    {c.matches.sameGoal && <span className='pill'>{t('buddy.sameGoal')}</span>}
                    {c.matches.sameLevel && <span className='pill'>{t('buddy.sameLevel')}</span>}
                    {c.matches.sameGym && <span className='pill'>{t('buddy.sameGym')}</span>}
                    {c.matches.sharedDays > 0 && <span className='pill'>{t('buddy.sharedDays', { count: c.matches.sharedDays })}</span>}
                  </div>
                  {c.requestPending
                    ? <span className='muted small'>{t('buddy.sent')}</span>
                    : <button className='btn small secondary' style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={() => run(() => post('/buddies/requests', { toUserId: c.userId }), t('buddy.sent'))}><UserPlus size={16} aria-hidden /> {t('buddy.send')}</button>}
                </article>
              ))}
      </section>
    </>
  )
}

export function Buddy () {
  const { t } = useTranslation()
  const { profile, setProfile } = useAuth()
  const current = useBuddy()
  const [run, busy] = useAct()
  let body
  if (current.isLoading) body = <Loading />
  else if (current.error) body = <ErrorState error={current.error} onRetry={current.refetch} />
  else if (current.data) body = <Current data={current.data} />
  else if (!profile?.buddyOptIn) {
    body = (
      <div className='panel stack' style={{ '--gap': '14px' }}>
        <h2>{t('buddy.optInTitle')}</h2>
        <p className='muted'>{t('buddy.optInBody')}</p>
        <button className='btn' style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={() => run(async () => setProfile(await put('/profile', { ...profile, buddyOptIn: true })))}>{t('buddy.turnOn')}</button>
      </div>
    )
  } else body = <Finder />
  return <div className='page'><PageHead title={t('buddy.title')} />{body}</div>
}

export function BuddyWorkout () {
  const { id } = useParams()
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['buddy', 'workout', id], queryFn: () => get(`/buddies/current/workouts/${id}`) })
  if (q.isLoading) return <Loading />
  if (q.error) return <div className='page'><PageHead title={t('buddy.title')} back='/buddy' /><ErrorState error={q.error} /></div>
  return (
    <div className='page'>
      <PageHead title={q.data.name || t('workout.untitled')} back='/buddy' />
      <WorkoutView exercises={q.data.exercises} />
    </div>
  )
}
