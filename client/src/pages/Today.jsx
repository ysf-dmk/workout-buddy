import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { Bell, ChevronRight, Play, Plus, TriangleAlert, Users } from 'lucide-react'
import { get } from '../lib/api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { exName, useActiveWorkout, useBuddy, useStartWorkout, useSuggestions, useSummary } from '../lib/hooks.js'
import { fmtDay } from '../lib/dates.js'
import { fmtNum, fmtVolume } from '../lib/units.js'
import WeekBar from '../components/WeekBar.jsx'
import SuggestionCard from '../components/SuggestionCard.jsx'
import { Ring } from '../components/charts.jsx'
import { ErrorState, Loading } from '../components/ui.jsx'
import { useUnread } from '../components/AppShell.jsx'

function useFreshPlate () {
  const [fresh] = useState(() => { try { const v = sessionStorage.getItem('wb_fresh'); sessionStorage.removeItem('wb_fresh'); return v } catch { return null } })
  return fresh
}

export default function Today () {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const { user, units } = useAuth()
  const summary = useSummary()
  const active = useActiveWorkout()
  const suggestions = useSuggestions()
  const buddy = useBuddy()
  const food = useQuery({ queryKey: ['nutrition', 'day'], queryFn: () => get('/nutrition/day') })
  const exercises = useQuery({ queryKey: ['progress', 'exercises'], queryFn: () => get('/progress/exercises') })
  const start = useStartWorkout()
  const fresh = useFreshPlate()
  const unread = useUnread()
  useEffect(() => { document.title = `${t('nav.today')} · Workout Buddy` }, [t])

  if (summary.isLoading) return <Loading />
  if (summary.error) return <ErrorState error={summary.error} onRetry={summary.refetch} />
  const s = summary.data
  const plateaus = (exercises.data || []).filter((e) => e.plateau.plateaued)
  const status = s.trainedToday ? t('today.trainedToday') : s.plannedToday ? t('today.plannedToday') : t('today.restDay')
  const cal = food.data?.totals.calories ?? 0
  const target = food.data?.target

  return (
    <div className='page'>
      <div className='page-head'>
        <h1>{t('today.hello', { name: user.displayName })}</h1>
        <Link to='/notifications' className='icon-btn more-link' aria-label={t('nav.notifications')} style={{ position: 'relative' }}>
          <Bell size={22} />{unread ? <span className='badge' style={{ position: 'absolute', top: 4, right: 2 }}>{unread}</span> : null}
        </Link>
      </div>

      <section className='section' aria-labelledby='week'>
        <header>
          <h2 id='week'>{t('today.weekBar')}</h2>
          <span className='muted small'>{fmtDay(s.today, L)}</span>
        </header>
        <WeekBar today={s.today} trainingDays={s.trainingDays} trained={s.recentDays} fresh={fresh} joined={s.joined} />
        <div className='row' style={{ alignItems: 'flex-end' }}>
          <div className='grow stack' style={{ '--gap': '6px' }}>
            {s.streak > 0
              ? <p><span className='streak-num num'>{s.streak}</span> <span className='muted'>{t('today.streakUnit', { count: s.streak })}</span></p>
              : <p style={{ fontWeight: 700, fontStretch: '115%', fontSize: '1.2rem' }}>{t('today.noStreak')}</p>}
            <p className='muted'>{status}{!s.trainedToday && s.nextPlannedDay && s.nextPlannedDay !== s.today ? ` ${t('today.nextSession', { day: fmtDay(s.nextPlannedDay, L, { weekday: 'long' }) })}` : ''}</p>
          </div>
        </div>
        {active.data
          ? <Link to='/workout' className='btn block'><Play size={18} aria-hidden /> {t('today.resume')}</Link>
          : <button className='btn block' onClick={() => start.mutate({})} disabled={start.isPending}><Plus size={18} aria-hidden /> {t('today.startWorkout')}</button>}
      </section>

      {suggestions.data?.length > 0 && (
        <section className='section' aria-labelledby='sugg'>
          <header><h2 id='sugg'>{t('today.suggestions')}</h2>{suggestions.data.length > 2 && <Link to='/progress' className='small'>{t('today.seeAll', { count: suggestions.data.length })}</Link>}</header>
          {suggestions.data.slice(0, 2).map((x) => <SuggestionCard key={x.id} s={x} />)}
        </section>
      )}

      <section className='section' aria-labelledby='stats'>
        <h2 id='stats'>{t('today.weekStats')}</h2>
        <div className='stat-row'>
          <div className='stat'><b>{s.last7Days.workouts}</b><span>{t('today.workoutsUnit', { count: s.last7Days.workouts })}</span></div>
          <div className='stat'><b>{fmtVolume(s.last7Days.volumeKg, units, L)}</b><span>{t('progress.metric.volumeKg')}</span></div>
        </div>
      </section>

      {plateaus.length > 0 && (
        <section className='section' aria-labelledby='plat'>
          <header><h2 id='plat'>{t('today.plateaus')}</h2>{plateaus.length > 3 && <Link to='/progress' className='small'>{t('today.seeAll', { count: plateaus.length })}</Link>}</header>
          <ul className='list panel tight'>
            {plateaus.slice(0, 3).map((e) => (
              <li key={e.exerciseId}>
                <Link to={`/progress/${e.exerciseId}`} className='list-row'>
                  <TriangleAlert size={20} color='#7a5a00' aria-hidden />
                  <span className='grow stack' style={{ '--gap': '2px' }}>
                    <span className='title'>{exName(e, L)}</span>
                    <span className='muted small'>{t('today.plateauHint', { count: e.plateau.sessionsWithoutProgress })}</span>
                  </span>
                  <ChevronRight size={18} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className='stack' style={{ '--gap': '12px' }}>
        <Link to='/nutrition' className='panel row' style={{ textDecoration: 'none', color: 'inherit' }}>
          <Ring value={cal} max={target || cal || 1} size={84} stroke={9}>
            <span className='num' style={{ fontWeight: 800, fontSize: '1.05rem' }}>{fmtNum(cal, L, 0)}</span>
          </Ring>
          <div className='grow stack' style={{ '--gap': '4px' }}>
            <h3>{t('today.calories')}</h3>
            <p className='muted small'>{target ? (cal <= target ? t('today.caloriesLeft', { count: target - cal }) : t('today.caloriesOver', { count: cal - target })) : t('today.noTarget')}</p>
          </div>
          <ChevronRight size={18} aria-hidden />
        </Link>

        <Link to='/buddy' className='panel row' style={{ textDecoration: 'none', color: 'inherit' }}>
          <span className='icon-btn filled' aria-hidden><Users size={20} /></span>
          <div className='grow stack' style={{ '--gap': '4px' }}>
            {buddy.data
              ? (<><h3>{t('today.buddyCard')}: {buddy.data.buddy.displayName}</h3><p className='muted small'>{t('today.streak', { count: buddy.data.buddy.streak })}</p></>)
              : (<><h3>{t('today.findBuddy')}</h3><p className='muted small'>{t('today.findBuddyHint')}</p></>)}
          </div>
          <ChevronRight size={18} aria-hidden />
        </Link>
      </div>
    </div>
  )
}
