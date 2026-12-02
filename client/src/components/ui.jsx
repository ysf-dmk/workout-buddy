import PropTypes from 'prop-types'
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, X } from 'lucide-react'

export function errorText (err, t) {
  if (!err) return null
  if (err.status === 0) return t('common.errorNetwork')
  return err.message || t('common.errorGeneric')
}

const ToastContext = createContext(() => {})
export function ToastProvider ({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((text, kind = 'info') => {
    const id = Math.random()
    setItems((xs) => [...xs, { id, text, kind }])
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 3200)
  }, [])
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className='toast-wrap' role='status' aria-live='polite'>
        {items.map((i) => <div key={i.id} className={`toast ${i.kind}`}>{i.text}</div>)}
      </div>
    </ToastContext.Provider>
  )
}
export const useToast = () => useContext(ToastContext)

export function Sheet ({ title, onClose, children, labelledBy }) {
  const { t } = useTranslation()
  const ref = useRef(null)
  const id = useId()
  useEffect(() => {
    const prev = document.activeElement
    const el = ref.current
    const first = el?.querySelector('input, select, textarea, button:not(.icon-btn)') || el
    first?.focus()
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.() }
  }, [onClose])
  return (
    <div className='scrim' onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className='sheet' role='dialog' aria-modal='true' aria-labelledby={labelledBy || id} ref={ref} tabIndex={-1}>
        <header>
          <h2 id={id}>{title}</h2>
          <button className='icon-btn' onClick={onClose} aria-label={t('common.close')}><X size={20} /></button>
        </header>
        {children}
      </div>
    </div>
  )
}

export function Confirm ({ title, body, confirmLabel, danger = true, onConfirm, onClose, busy }) {
  const { t } = useTranslation()
  return (
    <Sheet title={title} onClose={onClose}>
      <div className='stack' style={{ '--gap': '20px' }}>
        {body && <p className='muted'>{body}</p>}
        <div className='row'>
          <button className='btn secondary grow' onClick={onClose}>{t('common.cancel')}</button>
          <button className={`btn grow ${danger ? 'dark' : ''}`} onClick={onConfirm} disabled={busy}>{confirmLabel}</button>
        </div>
      </div>
    </Sheet>
  )
}

export function Loading () {
  const { t } = useTranslation()
  return <div className='loading' role='status'><div className='spinner' /><span className='sr-only'>{t('common.loading')}</span></div>
}

export function ErrorState ({ error, onRetry }) {
  const { t } = useTranslation()
  return (
    <div className='empty' role='alert'>
      <p>{errorText(error, t)}</p>
      {onRetry && <button className='btn secondary small' onClick={onRetry}>{t('common.retry')}</button>}
    </div>
  )
}

export function Empty ({ icon: Icon, children, action }) {
  return (
    <div className='empty'>
      {Icon && <Icon size={32} strokeWidth={1.6} aria-hidden />}
      <p>{children}</p>
      {action}
    </div>
  )
}

export function PageHead ({ title, back, children }) {
  const navigate = useNavigate()
  const { t } = useTranslation()
  return (
    <div className='page-head'>
      {back && <button className='icon-btn' onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(back))} aria-label={t('common.back')}><ArrowLeft size={22} /></button>}
      <h1>{title}</h1>
      {children}
    </div>
  )
}

export function Field ({ label, hint, error, children }) {
  return (
    <label className='field'>
      <span>{label}</span>
      {children}
      {error ? <small className='err'>{error}</small> : hint ? <small className='hint'>{hint}</small> : null}
    </label>
  )
}

export function Switch ({ checked, onChange, label, hint }) {
  return (
    <label className='switch'>
      <input type='checkbox' role='switch' checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className='stack' style={{ '--gap': '2px' }}>
        <span style={{ fontWeight: 650 }}>{label}</span>
        {hint && <small className='muted'>{hint}</small>}
      </span>
    </label>
  )
}

export function Stepper ({ value, onChange, step = 1, min = 0, label, inputMode = 'decimal' }) {
  const n = Number(value) || 0
  const round = (x) => Math.round(x * 100) / 100
  return (
    <div className='stepper'>
      <button type='button' tabIndex={-1} aria-hidden onClick={() => onChange(String(Math.max(min, round(n - step))))}>−</button>
      <input aria-label={label} inputMode={inputMode} value={value} onChange={(e) => onChange(e.target.value.replace(',', '.'))} onFocus={(e) => e.target.select()} />
      <button type='button' tabIndex={-1} aria-hidden onClick={() => onChange(String(round(n + step)))}>+</button>
    </div>
  )
}

export function Seg ({ options, value, onChange, label }) {
  return (
    <div className='seg' role='group' aria-label={label}>
      {options.map((o) => <button key={o.value} type='button' aria-pressed={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  )
}

export const PlateDot = ({ muscle }) => <span className={`plate-dot m-${muscle}`} aria-hidden />

export function useFormError () {
  const { t } = useTranslation()
  const [error, setError] = useState(null)
  const fieldError = (name) => error?.details?.find((d) => d.field === name)?.message
  return { error, setError, message: error && !error.details ? errorText(error, t) : error?.details ? null : null, fieldError, text: errorText(error, t) }
}

ToastProvider.propTypes = { children: PropTypes.node }

Sheet.propTypes = {
  title: PropTypes.node.isRequired,
  onClose: PropTypes.func.isRequired,
  children: PropTypes.node,
  labelledBy: PropTypes.string
}

Confirm.propTypes = {
  title: PropTypes.node.isRequired,
  body: PropTypes.node,
  confirmLabel: PropTypes.node.isRequired,
  danger: PropTypes.bool,
  onConfirm: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  busy: PropTypes.bool
}

ErrorState.propTypes = {
  error: PropTypes.shape({ status: PropTypes.number, message: PropTypes.string }),
  onRetry: PropTypes.func
}

Empty.propTypes = {
  icon: PropTypes.elementType,
  children: PropTypes.node,
  action: PropTypes.node
}

PageHead.propTypes = {
  title: PropTypes.node.isRequired,
  back: PropTypes.string,
  children: PropTypes.node
}

Field.propTypes = {
  label: PropTypes.node.isRequired,
  hint: PropTypes.node,
  error: PropTypes.node,
  children: PropTypes.node
}

Switch.propTypes = {
  checked: PropTypes.bool.isRequired,
  onChange: PropTypes.func.isRequired,
  label: PropTypes.node.isRequired,
  hint: PropTypes.node
}

Stepper.propTypes = {
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  onChange: PropTypes.func.isRequired,
  step: PropTypes.number,
  min: PropTypes.number,
  label: PropTypes.string,
  inputMode: PropTypes.string
}

Seg.propTypes = {
  options: PropTypes.arrayOf(PropTypes.shape({ value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired, label: PropTypes.node.isRequired })).isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func.isRequired,
  label: PropTypes.string
}

PlateDot.propTypes = { muscle: PropTypes.string.isRequired }
