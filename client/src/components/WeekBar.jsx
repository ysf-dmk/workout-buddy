import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { addDays, weekdayNames, weekdayOf } from '../lib/dates.js'

const COLORS = ['#e5484d', '#2f6fed', '#f2b600', '#1f9d68', '#ff6a3d', '#2f6fed', '#e5484d']

export function weekDays (today) {
  const offset = (weekdayOf(today) + 6) % 7
  return Array.from({ length: 7 }, (_, i) => addDays(today, i - offset))
}

export default function WeekBar ({ today, trainingDays = [], trained = [], fresh, joined = '' }) {
  const { t, i18n } = useTranslation()
  const days = weekDays(today)
  const names = weekdayNames(i18n.language, 'narrow')
  const done = new Set(trained)
  const W = 700
  const cy = 64
  const slot = W / 7
  const label = days.map((d) => {
    const planned = trainingDays.includes(weekdayOf(d)) && d >= joined
    const state = done.has(d) ? 'done' : planned ? (d < today ? 'missed' : 'planned') : 'rest'
    return `${names[weekdayOf(d)]}: ${state}`
  }).join(', ')
  return (
    <div className='weekbar panel'>
      <svg viewBox={`0 0 ${W} 128`} role='img' aria-label={`${t('today.weekBar')}. ${label}`}>
        <rect x='-24' y={cy - 5} width={W + 48} height='10' rx='5' fill='#b8c2bd' />
        <rect x='-14' y={cy - 9} width='12' height='18' rx='3' fill='#8a979e' />
        <rect x={W + 2} y={cy - 9} width='12' height='18' rx='3' fill='#8a979e' />
        {days.map((d, i) => {
          const x = slot * i + slot / 2
          const planned = trainingDays.includes(weekdayOf(d)) && d >= joined
          const isDone = done.has(d)
          const color = COLORS[i]
          if (isDone) {
            const h = planned ? 112 : 84
            return (
              <g key={d} className={`plate ${fresh === d ? 'new' : ''}`}>
                <rect x={x - 17} y={cy - h / 2} width='34' height={h} rx='8' fill={color} />
                <rect x={x - 17} y={cy - h / 2} width='34' height={h} rx='8' fill='none' stroke='rgba(0,0,0,.12)' />
                <rect x={x - 3} y={cy - h / 2 + 10} width='6' height={h - 20} rx='3' fill='rgba(255,255,255,.28)' />
              </g>
            )
          }
          if (planned && d < today) {
            return <rect key={d} x={x - 15} y={cy - 48} width='30' height='96' rx='8' fill='#e3e8e5' />
          }
          if (planned) {
            return <rect key={d} x={x - 16} y={cy - 54} width='32' height='108' rx='8' fill='#fff' stroke={d === today ? '#1d2b33' : '#b8c2bd'} strokeWidth='2' strokeDasharray={d === today ? '0' : '5 5'} />
          }
          return <circle key={d} cx={x} cy={cy} r='3' fill='#8a979e' />
        })}
      </svg>
      <div className='days' aria-hidden>
        {days.map((d) => <span key={d} className={d === today ? 'today' : ''}>{names[weekdayOf(d)]}</span>)}
      </div>
    </div>
  )
}



WeekBar.propTypes = {
  today: PropTypes.string.isRequired,
  trainingDays: PropTypes.arrayOf(PropTypes.number),
  trained: PropTypes.arrayOf(PropTypes.string),
  fresh: PropTypes.string,
  joined: PropTypes.string
}
