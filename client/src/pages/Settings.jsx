import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { del, patch, put } from '../lib/api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { Field, PageHead, Seg, Sheet, errorText, useToast } from '../components/ui.jsx'
import ProfileForm from '../components/ProfileForm.jsx'
import NotificationSettings from '../components/NotificationSettings.jsx'

export default function Settings () {
  const { t, i18n } = useTranslation()
  const { user, setUser, logout, profile } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const [sheet, setSheet] = useState(null)
  const [name, setName] = useState(user.displayName)
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' })
  const [delPw, setDelPw] = useState('')
  const [busy, setBusy] = useState(false)

  const update = async (body) => {
    try {
      const res = await patch('/me', body)
      setUser(res.user)
      if (body.locale) i18n.changeLanguage(body.locale)
      if (body.units) qc.invalidateQueries()
      toast(t('settings.saved'))
    } catch (err) { toast(errorText(err, t), 'error') }
  }
  const guarded = async (fn) => { setBusy(true); try { await fn() } catch (err) { toast(errorText(err, t), 'error') } finally { setBusy(false) } }

  return (
    <div className='page'>
      <PageHead title={t('settings.title')} />
      <section className='panel stack' style={{ '--gap': '18px' }} aria-labelledby='acc'>
        <h2 id='acc'>{t('settings.account')}</h2>
        <form className='row' style={{ alignItems: 'flex-end' }} onSubmit={(e) => { e.preventDefault(); update({ displayName: name.trim() }) }}>
          <Field label={t('settings.name')}><input className='input' value={name} onChange={(e) => setName(e.target.value)} maxLength={40} /></Field>
          <button className='btn secondary' disabled={!name.trim() || name === user.displayName}>{t('common.save')}</button>
        </form>
        <p className='muted small'>{user.email}</p>
        <div className='row spread wrap'><span style={{ fontWeight: 650 }}>{t('settings.language')}</span>
          <Seg label={t('settings.language')} value={user.locale} onChange={(l) => update({ locale: l })} options={[{ value: 'en', label: 'English' }, { value: 'fr', label: 'Français' }]} />
        </div>
        <div className='row spread wrap'><span style={{ fontWeight: 650 }}>{t('settings.units')}</span>
          <Seg label={t('settings.units')} value={user.units} onChange={(u) => update({ units: u })} options={[{ value: 'metric', label: t('settings.metric') }, { value: 'imperial', label: t('settings.imperial') }]} />
        </div>
      </section>

      <ul className='list panel tight'>
        <li><button className='list-row' onClick={() => setSheet('profile')}><span className='grow title'>{t('settings.profile')}</span><span className='muted small'>{profile && t(`goal.${profile.goal}`)}</span></button></li>
        <li><button className='list-row' onClick={() => setSheet('notifications')}><span className='grow title'>{t('notifications.settings')}</span></button></li>
        <li><button className='list-row' onClick={() => setSheet('password')}><span className='grow title'>{t('settings.password')}</span></button></li>
      </ul>

      <button className='btn secondary' style={{ alignSelf: 'flex-start' }} onClick={logout}><LogOut size={16} aria-hidden /> {t('auth.logout')}</button>

      <section className='stack' style={{ '--gap': '10px' }}>
        <p className='muted small'>{t('settings.deleteHint')}</p>
        <button className='btn danger' style={{ alignSelf: 'flex-start' }} onClick={() => setSheet('delete')}>{t('settings.deleteAccount')}</button>
      </section>

      {sheet === 'profile' && <Sheet title={t('settings.profile')} onClose={() => setSheet(null)}><ProfileForm submitLabel={t('common.save')} onSaved={() => { qc.invalidateQueries(); toast(t('settings.saved')); setSheet(null) }} /></Sheet>}
      {sheet === 'notifications' && <Sheet title={t('notifications.settings')} onClose={() => setSheet(null)}><NotificationSettings onSaved={() => setSheet(null)} /></Sheet>}
      {sheet === 'password' && (
        <Sheet title={t('settings.password')} onClose={() => setSheet(null)}>
          <form className='stack' style={{ '--gap': '16px' }} onSubmit={(e) => { e.preventDefault(); guarded(async () => { await put('/me/password', pw); toast(t('settings.passwordChanged')); setPw({ currentPassword: '', newPassword: '' }); setSheet(null) }) }}>
            <Field label={t('settings.currentPassword')}><input className='input' type='password' autoComplete='current-password' value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></Field>
            <Field label={t('settings.newPassword')} hint={t('auth.passwordHint')}><input className='input' type='password' autoComplete='new-password' value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></Field>
            <button className='btn block' disabled={busy || pw.newPassword.length < 8 || !pw.currentPassword}>{t('common.save')}</button>
          </form>
        </Sheet>
      )}
      {sheet === 'delete' && (
        <Sheet title={t('settings.deleteAccount')} onClose={() => setSheet(null)}>
          <form className='stack' style={{ '--gap': '16px' }} onSubmit={(e) => { e.preventDefault(); guarded(async () => { await del('/me', { password: delPw }); toast(t('settings.deleted')); logout() }) }}>
            <p className='muted'>{t('settings.deleteHint')}</p>
            <Field label={t('settings.deleteConfirm')}><input className='input' type='password' autoComplete='current-password' value={delPw} onChange={(e) => setDelPw(e.target.value)} /></Field>
            <button className='btn dark block' disabled={busy || !delPw}>{t('settings.deleteAccount')}</button>
          </form>
        </Sheet>
      )}
    </div>
  )
}
