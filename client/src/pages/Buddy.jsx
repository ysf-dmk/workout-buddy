import { useState } from 'react'
import PropTypes from 'prop-types'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronRight, Flame, Users } from 'lucide-react'
import { useAuth } from '../auth/AuthContext.jsx'
import useBuddies, { useBuddyWorkout } from '../hooks/useBuddies.js'
import { fmtDate } from '../lib/dates.js'
import { fmtVolume } from '../lib/units.js'
import { Confirm, Empty, ErrorState, Loading, PageHead } from '../components/ui.jsx'
import BuddyCard from '../components/BuddyCard.jsx'
import RequestRow from '../components/RequestRow.jsx'
import WorkoutView from '../components/WorkoutView.jsx'

function Current ({ data, busy, onEnd }) {
  const { t, i18n } = useTranslation()
  const { units } = useAuth()
  const L = i18n.language
  const [ending, setEnding] = useState(false)
  const b = data.buddy
  const confirmEnd = async () => {
    if (await onEnd()) setEnding(false)
  }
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
      <button className='btn danger' style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={() => setEnding(true)}>{t('buddy.end')}</button>
      {ending && <Confirm title={t('buddy.end')} body={t('buddy.endConfirm', { name: b.displayName })} confirmLabel={t('buddy.end')} busy={busy} onClose={() => setEnding(false)}
        onConfirm={confirmEnd} />}
    </>
  )
}

Current.propTypes = {
  data: PropTypes.object.isRequired,
  busy: PropTypes.bool,
  onEnd: PropTypes.func.isRequired
}

function Finder ({ candidates, requests, busy, sendRequest, acceptRequest, declineRequest, cancelRequest }) {
  const { t } = useTranslation()
  const { incoming = [], outgoing = [] } = requests.data || {}
  const showRequests = requests.isLoading || requests.error || incoming.length > 0 || outgoing.length > 0
  return (
    <>
      {showRequests && (
        <section className='section' aria-labelledby='req'>
          <h2 id='req'>{t('buddy.requests')}</h2>
          {requests.isLoading
            ? <Loading />
            : requests.error
              ? <ErrorState error={requests.error} onRetry={requests.refetch} />
              : (
                <ul className='list panel tight'>
                  {incoming.map((request) => (
                    <RequestRow key={request.id} requestId={request.id} name={request.fromName} direction='incoming'
                      busy={busy} onAccept={acceptRequest} onDecline={declineRequest} />
                  ))}
                  {outgoing.map((request) => (
                    <RequestRow key={request.id} requestId={request.id} name={request.toName} direction='outgoing'
                      busy={busy} onCancel={cancelRequest} />
                  ))}
                </ul>
                )}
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
              : candidates.data.map((candidate) => (
                <BuddyCard key={candidate.userId} candidate={candidate} onSend={sendRequest} busy={busy} />
              ))}
      </section>
    </>
  )
}

Finder.propTypes = {
  candidates: PropTypes.object.isRequired,
  requests: PropTypes.object.isRequired,
  busy: PropTypes.bool,
  sendRequest: PropTypes.func.isRequired,
  acceptRequest: PropTypes.func.isRequired,
  declineRequest: PropTypes.func.isRequired,
  cancelRequest: PropTypes.func.isRequired
}

export function Buddy () {
  const { t } = useTranslation()
  const { current, optedIn, busy, optIn, endPair, ...finder } = useBuddies()
  let body
  if (current.isLoading) body = <Loading />
  else if (current.error) body = <ErrorState error={current.error} onRetry={current.refetch} />
  else if (current.data) body = <Current data={current.data} busy={busy} onEnd={endPair} />
  else if (!optedIn) {
    body = (
      <div className='panel stack' style={{ '--gap': '14px' }}>
        <h2>{t('buddy.optInTitle')}</h2>
        <p className='muted'>{t('buddy.optInBody')}</p>
        <button className='btn' style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={optIn}>{t('buddy.turnOn')}</button>
      </div>
    )
  } else body = <Finder {...finder} busy={busy} />
  return <div className='page'><PageHead title={t('buddy.title')} />{body}</div>
}

export function BuddyWorkout () {
  const { id } = useParams()
  const { t } = useTranslation()
  const q = useBuddyWorkout(id)
  if (q.isLoading) return <Loading />
  if (q.error) return <div className='page'><PageHead title={t('buddy.title')} back='/buddy' /><ErrorState error={q.error} onRetry={q.refetch} /></div>
  return (
    <div className='page'>
      <PageHead title={q.data.name || t('workout.untitled')} back='/buddy' />
      <WorkoutView exercises={q.data.exercises} />
    </div>
  )
}
