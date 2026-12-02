import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import useNotifications from '../hooks/useNotifications.js'
import { ErrorState, Field, Loading, Switch, errorText, useToast } from './ui.jsx'

export default function NotificationSettings ({ onSaved }) {
  const { t } = useTranslation()
  const toast = useToast()
  const { settings: q, saveSettings } = useNotifications(true)
  const [s, setS] = useState(null)
  useEffect(() => { if (q.data) setS(q.data) }, [q.data])
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />
  if (!s) return <Loading />
  return (
    <form className='stack' style={{ '--gap': '18px' }} onSubmit={async (e) => {
      e.preventDefault()
      if (saveSettings.isPending) return
      try { await saveSettings.mutateAsync(s); toast(t('settings.saved')); onSaved?.() } catch (err) { toast(errorText(err, t), 'error') }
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
      <button className='btn block' disabled={saveSettings.isPending}>{t('common.save')}</button>
    </form>
  )
}

NotificationSettings.propTypes = { onSaved: PropTypes.func }
