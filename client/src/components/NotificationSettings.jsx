import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { get, put } from '../lib/api.js'
import { Field, Switch, errorText, useToast } from './ui.jsx'

export default function NotificationSettings ({ onSaved }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const toast = useToast()
  const q = useQuery({ queryKey: ['notifications', 'settings'], queryFn: () => get('/notifications/settings') })
  const [s, setS] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (q.data) setS(q.data) }, [q.data])
  if (!s) return null
  return (
    <form className='stack' style={{ '--gap': '18px' }} onSubmit={async (e) => {
      e.preventDefault()
      setBusy(true)
      try { const saved = await put('/notifications/settings', s); qc.setQueryData(['notifications', 'settings'], saved); toast(t('settings.saved')); onSaved?.() } catch (err) { toast(errorText(err, t), 'error') } finally { setBusy(false) }
    }}>
      <Switch checked={s.enabled} onChange={(v) => setS({ ...s, enabled: v })} label={t('notifications.enabled')} hint={t('notifications.enabledHint')} />
      <Field label={t('notifications.maxPerDay')}>
        <select className='select' value={s.maxPerDay} onChange={(e) => setS({ ...s, maxPerDay: Number(e.target.value) })} disabled={!s.enabled}>
          {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </Field>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }} className='stack'>
        <legend style={{ fontWeight: 650, marginBottom: 8 }}>{t('notifications.quiet')}</legend>
        <div className='row'>
          <Field label={t('notifications.from')}><input className='input' type='time' value={s.quietStart} onChange={(e) => setS({ ...s, quietStart: e.target.value })} /></Field>
          <Field label={t('notifications.to')}><input className='input' type='time' value={s.quietEnd} onChange={(e) => setS({ ...s, quietEnd: e.target.value })} /></Field>
        </div>
      </fieldset>
      <button className='btn block' disabled={busy}>{t('common.save')}</button>
    </form>
  )
}
