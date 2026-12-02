import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import PropTypes from 'prop-types'
import { TrendingUp } from 'lucide-react'
import { useSuggestionActions } from '../hooks/useSuggestions.js'
import { fromDisplay, toDisplay, unitLabel, fmtNum } from '../lib/units.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { exName } from '../lib/hooks.js'
import { errorText, Sheet, Stepper, useToast } from './ui.jsx'

export default function SuggestionCard ({ s }) {
  const { t, i18n } = useTranslation()
  const { units } = useAuth()
  const toast = useToast()
  const [adjust, setAdjust] = useState(false)
  const { accept, dismiss, loading: busy } = useSuggestionActions(s.id)
  const [w, setW] = useState(String(toDisplay(s.suggested.weightKg, units)))
  const [r, setR] = useState(String(s.suggested.reps))
  const L = i18n.language
  const show = (x) => (x.weightKg > 0 ? `${x.sets ? `${x.sets}×` : ''}${x.reps} @ ${fmtNum(toDisplay(x.weightKg, units), L)} ${unitLabel(units)}` : `${x.sets ? `${x.sets}×` : ''}${x.reps} ${t('common.reps')}`)

  const act = async (path, body, msg) => {
    try {
      if (path === 'dismiss') {
        await dismiss()
      } else {
        await accept(body)
      }

      toast(msg)
      setAdjust(false)
    } catch (err) {
      toast(errorText(err, t), 'error')
    }
  }

  return (
    <div className='panel stack' style={{ '--gap': '14px' }}>
      <div className='row' style={{ alignItems: 'flex-start' }}>
        <span className='pill good'><TrendingUp size={16} aria-hidden /></span>
        <div className='grow stack' style={{ '--gap': '4px' }}>
          <h3>{exName(s, L)}</h3>
          <p className='muted small'>{t('suggestion.body', { current: show({ ...s.current, sets: s.current?.sets }), next: show({ ...s.suggested, sets: s.current?.sets }) })}</p>
        </div>
      </div>
      <div className='row wrap' style={{ '--gap': '8px' }}>
        <button className='btn small' disabled={busy} onClick={() => act('accept', {}, t('suggestion.accepted'))}>{t('suggestion.accept')}</button>
        <button className='btn small secondary' disabled={busy} onClick={() => setAdjust(true)}>{t('suggestion.adjust')}</button>
        <button className='btn small ghost' disabled={busy} onClick={() => act('dismiss', {}, t('suggestion.dismissed'))}>{t('suggestion.dismiss')}</button>
      </div>
      {adjust && (
        <Sheet title={t('suggestion.adjustTitle')} onClose={() => setAdjust(false)}>
          <div className='stack' style={{ '--gap': '18px' }}>
            <p className='muted'>{exName(s, L)}</p>
            <div className='row'>
              {s.suggested.weightKg > 0 && (
                <label className='field grow'><span>{t('workout.weight')} ({unitLabel(units)})</span><Stepper value={w} onChange={setW} step={units === 'imperial' ? 5 : 2.5} label={t('workout.weight')} /></label>
              )}
              <label className='field grow'><span>{t('workout.reps')}</span><Stepper value={r} onChange={setR} step={1} min={1} inputMode='numeric' label={t('workout.reps')} /></label>
            </div>
            <button className='btn block' disabled={busy} onClick={() => act('accept', { weightKg: fromDisplay(w, units), reps: Math.max(1, Math.round(Number(r) || 1)) }, t('suggestion.accepted'))}>{t('suggestion.accept')}</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}


SuggestionCard.propTypes = {
  s: PropTypes.shape({
    id: PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.number
    ]).isRequired,
    name: PropTypes.string.isRequired,
    nameFr: PropTypes.string,
    current: PropTypes.shape({
      sets: PropTypes.number,
      weightKg: PropTypes.number,
      reps: PropTypes.number
    }).isRequired,
    suggested: PropTypes.shape({
      weightKg: PropTypes.number.isRequired,
      reps: PropTypes.number.isRequired
    }).isRequired
  }).isRequired
}
