import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/AuthContext.jsx'
import { errorText, Field, Seg } from '../components/ui.jsx'
import Logo from '../components/Logo.jsx'

function LangSwitch () {
  const { i18n } = useTranslation()
  return <Seg label='Language' value={i18n.language} onChange={(l) => i18n.changeLanguage(l)} options={[{ value: 'en', label: 'EN' }, { value: 'fr', label: 'FR' }]} />
}

function HeroBar () {
  const plates = [['#e5484d', 112], ['#2f6fed', 112], ['#f2b600', 96], ['#1f9d68', 84]]
  return (
    <svg className='hero-plates' viewBox='0 0 360 140' aria-hidden>
      <rect x='0' y='65' width='360' height='10' rx='5' fill='#b8c2bd' />
      {plates.map(([c, h], i) => (
        <g key={i} className='plate' style={{ animation: `plate-on .6s ${0.12 * i + 0.1}s cubic-bezier(.2,.8,.2,1) both` }}>
          <rect x={40 + i * 40} y={70 - h / 2} width='32' height={h} rx='8' fill={c} />
          <rect x={53 + i * 40} y={70 - h / 2 + 10} width='6' height={h - 20} rx='3' fill='rgba(255,255,255,.28)' />
        </g>
      ))}
      <rect x='206' y='60' width='14' height='20' rx='3' fill='#8a979e' />
    </svg>
  )
}

export function Welcome () {
  const { t } = useTranslation()
  return (
    <div className='auth'>
      <div className='auth-card'>
        <div className='row spread'><span className='brand'><Logo /> {t('app.name')}</span><LangSwitch /></div>
        <HeroBar />
        <div className='stack'>
          <h1 style={{ fontSize: '2.4rem' }}>{t('app.name')}</h1>
          <p className='muted' style={{ fontSize: '1.1rem' }}>{t('auth.tagline')}</p>
        </div>
        <div className='stack' style={{ '--gap': '10px' }}>
          <Link className='btn block' to='/register'>{t('auth.createAccount')}</Link>
          <Link className='btn secondary block' to='/login'>{t('auth.haveAccount')}</Link>
        </div>
      </div>
    </div>
  )
}

function AuthForm ({ mode }) {
  const { t } = useTranslation()
  const auth = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '', displayName: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const fieldErr = (f) => error?.details?.find((d) => d.field === f)?.message
  const submit = async (e) => {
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
  const isLogin = mode === 'login'
  return (
    <div className='auth'>
      <form className='auth-card' onSubmit={submit} noValidate>
        <div className='row spread'><Link to='/welcome' className='brand'><Logo /> {t('app.name')}</Link><LangSwitch /></div>
        <h1>{isLogin ? t('auth.welcomeBack') : t('auth.startTitle')}</h1>
        {error && !error.details && <div className='form-error' role='alert'>{errorText(error, t)}</div>}
        <div className='stack' style={{ '--gap': '16px' }}>
          {!isLogin && (
            <Field label={t('auth.name')} error={fieldErr('displayName')}>
              <input className='input' value={form.displayName} onChange={set('displayName')} autoComplete='given-name' required aria-invalid={!!fieldErr('displayName')} />
            </Field>
          )}
          <Field label={t('auth.email')} error={fieldErr('email')}>
            <input className='input' type='email' value={form.email} onChange={set('email')} autoComplete='email' required aria-invalid={!!fieldErr('email')} />
          </Field>
          <Field label={t('auth.password')} hint={isLogin ? null : t('auth.passwordHint')} error={fieldErr('password')}>
            <input className='input' type='password' value={form.password} onChange={set('password')} autoComplete={isLogin ? 'current-password' : 'new-password'} required aria-invalid={!!fieldErr('password')} />
          </Field>
        </div>
        <button className='btn block' disabled={busy}>
          {isLogin ? (busy ? t('auth.loggingIn') : t('auth.login')) : (busy ? t('auth.registering') : t('auth.register'))}
        </button>
        <p className='center muted'>
          {isLogin ? t('auth.noAccount') : t('auth.alreadyHave')}{' '}
          <Link to={isLogin ? '/register' : '/login'}>{isLogin ? t('auth.signUp') : t('auth.login')}</Link>
        </p>
      </form>
    </div>
  )
}

export const Login = () => <AuthForm mode='login' />
export const Register = () => <AuthForm mode='register' />
