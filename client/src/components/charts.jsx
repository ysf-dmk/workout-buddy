import PropTypes from 'prop-types'
import { useEffect, useId, useRef, useState } from 'react'

function useWidth (fallback = 360) {
  const ref = useRef(null)
  const [w, setW] = useState(fallback)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

export function LineChart ({ points, format = (v) => v, formatX = (x) => x, target, height = 220 }) {
  const gid = useId().replace(/:/g, '')
  const [ref, W] = useWidth()
  const H = height
  const pad = { l: 44, r: 16, t: 16, b: 28 }
  if (!points.length) return <div ref={ref} />
  const ys = points.map((p) => p.y).concat(target != null ? [target] : [])
  let min = Math.min(...ys)
  let max = Math.max(...ys)
  if (min === max) { min = min * 0.9; max = max * 1.1 || 1 }
  const span = max - min
  min = Math.max(0, min - span * 0.15)
  max = max + span * 0.15
  const x = (i) => pad.l + (points.length === 1 ? (W - pad.l - pad.r) / 2 : (i / (points.length - 1)) * (W - pad.l - pad.r))
  const y = (v) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b)
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ')
  const area = `${path} L${x(points.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`
  const best = Math.max(...points.map((p) => p.y))
  const ticks = [0, 0.5, 1].map((f) => min + (max - min) * f)
  return (
    <div ref={ref}>
    <svg className='chart' viewBox={`0 0 ${W} ${H}`} role='img' aria-label={points.map((p) => `${formatX(p.x)}: ${format(p.y)}`).join(', ')}>
      <defs>
        <linearGradient id={`chartFill${gid}`} x1='0' x2='0' y1='0' y2='1'>
          <stop offset='0%' stopColor='#ff6a3d' stopOpacity='.22' />
          <stop offset='100%' stopColor='#ff6a3d' stopOpacity='0' />
        </linearGradient>
      </defs>
      {ticks.map((v, i) => (
        <g key={i}>
          <line className='gridline' x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} />
          <text className='axis' x={pad.l - 8} y={y(v) + 4} textAnchor='end'>{format(v)}</text>
        </g>
      ))}
      {target != null && <line className='target' x1={pad.l} x2={W - pad.r} y1={y(target)} y2={y(target)} />}
      <path d={area} fill={`url(#chartFill${gid})`} />
      <path className='line' d={path} />
      {points.map((p, i) => <circle key={i} className={`dot ${p.y === best ? 'pr' : ''}`} cx={x(i)} cy={y(p.y)} r={p.y === best ? 6 : 4.5} />)}
      <text className='axis' x={x(0)} y={H - 8} textAnchor={points.length === 1 ? 'middle' : 'start'}>{formatX(points[0].x)}</text>
      {points.length > 1 && <text className='axis' x={x(points.length - 1)} y={H - 8} textAnchor='end'>{formatX(points[points.length - 1].x)}</text>}
    </svg>
    </div>
  )
}

export function Bars ({ values, labels, highlight, format = (v) => v, target }) {
  const [ref, W] = useWidth()
  const H = 160
  const pad = { t: 20, b: 24 }
  const max = Math.max(...values, target || 0, 1)
  const bw = W / values.length
  const y = (v) => pad.t + (1 - v / max) * (H - pad.t - pad.b)
  return (
    <div ref={ref}>
    <svg className='chart' viewBox={`0 0 ${W} ${H}`} role='img' aria-label={values.map((v, i) => `${labels[i]}: ${format(v)}`).join(', ')}>
      {target ? <line className='target' x1={0} x2={W} y1={y(target)} y2={y(target)} /> : null}
      {values.map((v, i) => (
        <g key={i}>
          <rect className={`bar ${i === highlight ? 'on' : ''}`} x={i * bw + bw * 0.22} width={bw * 0.56} y={y(v)} height={Math.max(H - pad.b - y(v), v ? 3 : 0)} rx='6' />
          <text className='axis' x={i * bw + bw / 2} y={H - 6} textAnchor='middle'>{labels[i]}</text>
        </g>
      ))}
    </svg>
    </div>
  )
}

export function Ring ({ value, max, size = 120, stroke = 12, children, color }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = max ? Math.min(value / max, 1) : 0
  return (
    <div className='ring-wrap' style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden>
        <circle className='ring-track' cx={size / 2} cy={size / 2} r={r} fill='none' strokeWidth={stroke} />
        <circle className='ring-fill' cx={size / 2} cy={size / 2} r={r} fill='none' strokeWidth={stroke} strokeLinecap='round'
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={color ? { stroke: color } : undefined} />
      </svg>
      <div className='label'>{children}</div>
    </div>
  )
}



LineChart.propTypes = {
  points: PropTypes.arrayOf(
    PropTypes.shape({
      x: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      y: PropTypes.number.isRequired
    })
  ).isRequired,
  format: PropTypes.func,
  formatX: PropTypes.func,
  target: PropTypes.number,
  height: PropTypes.number
}

Bars.propTypes = {
  values: PropTypes.arrayOf(PropTypes.number).isRequired,
  labels: PropTypes.arrayOf(
    PropTypes.oneOfType([PropTypes.string, PropTypes.number])
  ).isRequired,
  highlight: PropTypes.number,
  format: PropTypes.func,
  target: PropTypes.number
}

Ring.propTypes = {
  value: PropTypes.number.isRequired,
  max: PropTypes.number.isRequired,
  size: PropTypes.number,
  stroke: PropTypes.number,
  children: PropTypes.node,
  color: PropTypes.string
}
