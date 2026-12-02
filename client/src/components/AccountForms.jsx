import { useState } from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { Field } from './ui.jsx'

export function PasswordForm ({ busy, onSubmit }) {
  const { t } = useTranslation()
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' })
  return (
    <form className='stack' style={{ '--gap': '16px' }} onSubmit={(e) => { e.preventDefault(); onSubmit(pw) }}>
      <Field label={t('settings.currentPassword')}><input className='input' type='password' autoComplete='current-password' value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></Field>
      <Field label={t('settings.newPassword')} hint={t('auth.passwordHint')}><input className='input' type='password' autoComplete='new-password' value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></Field>
      <button className='btn block' disabled={busy || pw.newPassword.length < 8 || !pw.currentPassword}>{t('common.save')}</button>
    </form>
  )
}

PasswordForm.propTypes = {
  busy: PropTypes.bool,
  onSubmit: PropTypes.func.isRequired
}

export function DeleteAccountForm ({ busy, onSubmit }) {
  const { t } = useTranslation()
  const [password, setPassword] = useState('')
  return (
    <form className='stack' style={{ '--gap': '16px' }} onSubmit={(e) => { e.preventDefault(); onSubmit(password) }}>
      <p className='muted'>{t('settings.deleteHint')}</p>
      <Field label={t('settings.deleteConfirm')}><input className='input' type='password' autoComplete='current-password' value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
      <button className='btn dark block' disabled={busy || !password}>{t('settings.deleteAccount')}</button>
    </form>
  )
}

DeleteAccountForm.propTypes = {
  busy: PropTypes.bool,
  onSubmit: PropTypes.func.isRequired
}
