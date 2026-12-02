import PropTypes from 'prop-types'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import i18n from '../i18n/index.js'
import { get, post, setUnauthorizedHandler, tokenStore } from '../lib/api.js'

const AuthContext = createContext(null)

export function AuthProvider ({ children }) {
  const qc = useQueryClient()
  const [state, setState] = useState({ status: tokenStore.get() ? 'loading' : 'guest', user: null, profile: null })

  const refresh = useCallback(async () => {
    try {
      const me = await get('/me')
      setState({ status: 'ready', user: me.user, profile: me.profile })
      if (me.user.locale && i18n.language !== me.user.locale) i18n.changeLanguage(me.user.locale)
      return me
    } catch {
      tokenStore.set(null)
      setState({ status: 'guest', user: null, profile: null })
      return null
    }
  }, [])

  const logout = useCallback(async () => {
    try { await post('/auth/logout') } catch {}
    tokenStore.set(null)
    qc.clear()
    setState({ status: 'guest', user: null, profile: null })
  }, [qc])

  useEffect(() => {
    setUnauthorizedHandler(() => { tokenStore.set(null); qc.clear(); setState({ status: 'guest', user: null, profile: null }) })
    if (tokenStore.get()) refresh()
  }, [refresh, qc])

  const signIn = useCallback(async (path, body) => {
    const res = await post(path, body)
    tokenStore.set(res.token)
    return refresh()
  }, [refresh])

  const value = useMemo(() => ({
    ...state,
    units: state.user?.units || 'metric',
    login: (email, password) => signIn('/auth/login', { email, password }),
    register: (data) => signIn('/auth/register', { ...data, locale: i18n.language === 'fr' ? 'fr' : 'en', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    logout,
    refresh,
    setProfile: (profile) => setState((s) => ({ ...s, profile })),
    setUser: (user) => setState((s) => ({ ...s, user }))
  }), [state, signIn, logout, refresh])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

AuthProvider.propTypes = { children: PropTypes.node }

export const useAuth = () => useContext(AuthContext)
