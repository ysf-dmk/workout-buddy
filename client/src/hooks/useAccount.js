import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { del, patch, put } from '../lib/api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { errorText, useToast } from '../components/ui.jsx'

// Account actions of the settings page: update the account, change the password, delete the account.
export default function useAccount () {
  const { t, i18n } = useTranslation()
  const { setUser, logout } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  async function guarded (fn) {
    setBusy(true)
    try {
      await fn()
      return true
    } catch (err) {
      toast(errorText(err, t), 'error')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function updateAccount (body) {
    try {
      const res = await patch('/me', body)
      setUser(res.user)
      if (body.locale) i18n.changeLanguage(body.locale)
      if (body.units) qc.invalidateQueries()
      toast(t('settings.saved'))
    } catch (err) {
      toast(errorText(err, t), 'error')
    }
  }

  const changePassword = (body) => guarded(async () => {
    await put('/me/password', body)
    toast(t('settings.passwordChanged'))
  })

  const deleteAccount = (password) => guarded(async () => {
    await del('/me', { password })
    toast(t('settings.deleted'))
    logout()
  })

  return { busy, updateAccount, changePassword, deleteAccount }
}
