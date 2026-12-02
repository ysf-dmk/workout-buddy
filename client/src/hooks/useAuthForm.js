import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'

// State and submit logic of the login and register forms (mode: 'login' or 'register').
export default function useAuthForm (mode) {
  const auth = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '', displayName: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const fieldError = (name) => error?.details?.find((d) => d.field === name)?.message

  async function submit (e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const me = mode === 'login' ? await auth.login(form.email, form.password) : await auth.register(form)
      navigate(me?.profile ? '/' : '/onboarding', { replace: true })
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return { form, set, submit, busy, error, fieldError }
}
