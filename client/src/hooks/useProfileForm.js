import { useState } from 'react'
import { put } from '../lib/api.js'
import { useAuth } from '../auth/AuthContext.jsx'

// State and submit logic of the training profile form.
export default function useProfileForm (onSaved) {
  const { profile, setProfile } = useAuth()
  const [form, setForm] = useState(() => ({
    goal: profile?.goal || '',
    experience: profile?.experience || '',
    trainingDays: profile?.trainingDays || [],
    gym: profile?.gym || '',
    buddyOptIn: profile?.buddyOptIn ?? true,
    calorieTarget: profile?.calorieTarget ? String(profile.calorieTarget) : ''
  }))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  const toggleDay = (day) => setForm((f) => ({
    ...f,
    trainingDays: f.trainingDays.includes(day) ? f.trainingDays.filter((d) => d !== day) : [...f.trainingDays, day]
  }))
  const missing = !form.goal || !form.experience || !form.trainingDays.length || !form.gym.trim()
  const hasFieldError = (name) => !!error?.details?.find((d) => d.field === name)

  async function submit (e) {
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

  return { form, setField, toggleDay, missing, hasFieldError, submit, busy, error }
}
