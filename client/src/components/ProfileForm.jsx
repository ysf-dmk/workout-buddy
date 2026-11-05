import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { put } from '../lib/api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { errorText, Field, Switch } from './ui.jsx'
import { weekdayNames } from '../lib/dates.js'

const GOALS = ['build_muscle', 'lose_fat', 'get_stronger', 'stay_fit']
const LEVELS = ['beginner', 'intermediate', 'advanced']
const ORDER = [1, 2, 3, 4, 5, 6, 0]

export default function ProfileForm ({ onSaved, submitLabel }) {
  const { t, i18n } = useTranslation()
  const { profile, setProfile } = useAuth()
  const [form, setForm] = useState(() => ({
    goal: profile?.goal || '', experience: profile?.experience || '', trainingDays: profile?.trainingDays || [], gym: profile?.gym || '',
    buddyOptIn: profile?.buddyOptIn ?? true, calorieTarget: profile?.calorieTarget ? String(profile.calorieTarget) : ''
  }))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const days = weekdayNames(i18n.language, 'short')
  const fieldErr = (f) => error?.details?.find((d) => d.field === f) && t('common.errorGeneric')
  const toggleDay = (d) => setForm((f) => ({ ...f, trainingDays: f.trainingDays.includes(d) ? f.trainingDays.filter((x) => x !== d) : [...f.trainingDays, d] }))
  const missing = !form.goal || !form.experience || !form.trainingDays.length || !form.gym.trim()

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const saved = await put('/profile', { ...form, calorieTarget: form.calorieTarget ? Number(form.calorieTarget) : null })
      setProfile(saved)
      onSaved?.(saved)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className='stack' style={{ '--gap': '28px' }} onSubmit={submit}>
      <fieldset className='section' style={{ border: 0, padding: 0, margin: 0 }}>
        <legend><h2 style={{ marginBottom: 12 }}>{t('onboarding.goal')}</h2></legend>
        <div className='choice-grid'>
          {GOALS.map((g) => <button type='button' key={g} className='choice' aria-pressed={form.goal === g} onClick={() => setForm({ ...form, goal: g })}><b>{t(`goal.${g}`)}</b></button>)}
        </div>
      </fieldset>
      <fieldset className='section' style={{ border: 0, padding: 0, margin: 0 }}>
        <legend><h2 style={{ marginBottom: 12 }}>{t('onboarding.experience')}</h2></legend>
        <div className='stack' style={{ '--gap': '8px' }}>
          {LEVELS.map((l) => (
            <button type='button' key={l} className='choice' aria-pressed={form.experience === l} onClick={() => setForm({ ...form, experience: l })}>
              <b>{t(`level.${l}`)}</b><small>{t(`levelHint.${l}`)}</small>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className='section' style={{ border: 0, padding: 0, margin: 0 }}>
        <legend><h2 style={{ marginBottom: 12 }}>{t('onboarding.days')}</h2></legend>
        <div className='chips'>
          {ORDER.map((d) => <button type='button' key={d} className='chip day' aria-pressed={form.trainingDays.includes(d)} onClick={() => toggleDay(d)} aria-label={weekdayNames(i18n.language, 'long')[d]}>{days[d].slice(0, 2)}</button>)}
        </div>
      </fieldset>
      <Field label={t('onboarding.gym')} error={fieldErr('gym')}>
        <input className='input' value={form.gym} onChange={(e) => setForm({ ...form, gym: e.target.value })} placeholder={t('onboarding.gymPlaceholder')} maxLength={80} />
      </Field>
      <Field label={`${t('onboarding.calories')} (${t('common.optional')})`} hint={t('onboarding.caloriesHint')} error={fieldErr('calorieTarget')}>
        <input className='input' inputMode='numeric' value={form.calorieTarget} onChange={(e) => setForm({ ...form, calorieTarget: e.target.value.replace(/\D/g, '') })} placeholder='2200' />
      </Field>
      <Switch checked={form.buddyOptIn} onChange={(v) => setForm({ ...form, buddyOptIn: v })} label={t('onboarding.buddy')} hint={t('onboarding.buddyHint')} />
      {error && <div className='form-error' role='alert'>{error.details ? error.details.map((d) => d.message).join(' ') : errorText(error, t)}</div>}
      <button className='btn block' disabled={busy || missing}>{busy ? t('common.saving') : submitLabel || t('onboarding.finish')}</button>
    </form>
  )
}
