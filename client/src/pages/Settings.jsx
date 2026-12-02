import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { useAuth } from '../auth/AuthContext.jsx'
import { Field, PageHead, Seg, Sheet, useToast } from '../components/ui.jsx'
import { DeleteAccountForm, PasswordForm } from '../components/AccountForms.jsx'
import useAccount from '../hooks/useAccount.js'
import ProfileForm from '../components/ProfileForm.jsx'
import NotificationSettings from '../components/NotificationSettings.jsx'

export default function Settings () {
  const { t } = useTranslation()
  const { user, logout, profile } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const [sheet, setSheet] = useState(null)
  const [name, setName] = useState(user.displayName)
  const { busy, updateAccount: update, changePassword, deleteAccount } = useAccount()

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
          <PasswordForm busy={busy} onSubmit={async (body) => { if (await changePassword(body)) setSheet(null) }} />
        </Sheet>
      )}
      {sheet === 'delete' && (
        <Sheet title={t('settings.deleteAccount')} onClose={() => setSheet(null)}>
          <DeleteAccountForm busy={busy} onSubmit={deleteAccount} />
        </Sheet>
      )}
    </div>
  )
}
