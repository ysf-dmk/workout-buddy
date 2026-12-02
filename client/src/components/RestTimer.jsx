import PropTypes from 'prop-types'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Timer } from 'lucide-react'
import { Sheet } from './ui.jsx'

const KEY = 'wb_rest'
const PRESETS = [60, 90, 120, 180]

export function useRestTimer () {
  const [state, setState] = useState(() => { try { return JSON.parse(sessionStorage.getItem(KEY)) || { endAt: null, length: 90 } } catch { return { endAt: null, length: 90 } } })
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(state)) } catch {} }, [state])
  useEffect(() => {
    if (!state.endAt) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [state.endAt])
  const left = state.endAt ? Math.max(0, Math.ceil((state.endAt - now) / 1000)) : 0
  return {
    left,
    length: state.length,
    running: !!state.endAt && left > 0,
    finished: !!state.endAt && left === 0,
    start: (len = state.length) => { setNow(Date.now()); setState({ endAt: Date.now() + len * 1000, length: len }) },
    add: (s) => setState((x) => ({ ...x, endAt: (x.endAt || Date.now()) + s * 1000 })),
    stop: () => setState((x) => ({ ...x, endAt: null }))
  }
}

const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function RestTimer ({ timer }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const announced = useRef(false)
  useEffect(() => {
    if (timer.finished && !announced.current) {
      announced.current = true
      try { navigator.vibrate?.([200, 100, 200]) } catch {}
      setOpen(true)
    }
    if (timer.running) announced.current = false
  }, [timer.finished, timer.running])

  const r = 88
  const c = 2 * Math.PI * r
  const pct = timer.length ? timer.left / timer.length : 0
  return (
    <>
      {(timer.running || timer.finished) && !open && (
        <button className='btn dark rest-chip num' onClick={() => setOpen(true)} aria-label={t('workout.restTimer')}>
          <Timer size={18} aria-hidden /> {timer.finished ? t('common.done') : mmss(timer.left)}
        </button>
      )}
      {open && (
        <Sheet title={t('workout.restTimer')} onClose={() => { setOpen(false); if (timer.finished) timer.stop() }}>
          <div className='stack' style={{ '--gap': '20px' }}>
            <div className='rest-ring'>
              <svg viewBox='0 0 200 200' aria-hidden>
                <circle cx='100' cy='100' r={r} fill='none' strokeWidth='12' className='ring-track' />
                <circle cx='100' cy='100' r={r} fill='none' strokeWidth='12' strokeLinecap='round' className='ring-fill' strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: 'stroke-dashoffset .25s linear' }} />
              </svg>
              <div className='t' role='timer' aria-live='off'>{mmss(timer.left)}</div>
            </div>
            {timer.finished && <p className='center' role='alert' style={{ fontWeight: 700 }}>{t('workout.restDone')}</p>}
            <div className='chips' style={{ justifyContent: 'center' }}>
              {PRESETS.map((p) => <button key={p} className='chip' aria-pressed={timer.length === p && timer.running} onClick={() => timer.start(p)}>{mmss(p)}</button>)}
            </div>
            <div className='row'>
              <button className='btn secondary grow' onClick={() => timer.add(15)} disabled={!timer.running}>+15 s</button>
              <button className='btn grow' onClick={() => { timer.stop(); setOpen(false) }}>{t('workout.skip')}</button>
            </div>
          </div>
        </Sheet>
      )}
    </>
  )
}



RestTimer.propTypes = {
  timer: PropTypes.shape({
    left: PropTypes.number.isRequired,
    length: PropTypes.number.isRequired,
    running: PropTypes.bool.isRequired,
    finished: PropTypes.bool.isRequired,
    start: PropTypes.func.isRequired,
    add: PropTypes.func.isRequired,
    stop: PropTypes.func.isRequired
  }).isRequired
}
