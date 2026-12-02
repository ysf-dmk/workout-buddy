import { useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/AuthContext.jsx'
import { errorText, useToast } from '../components/ui.jsx'
import { del, get, post, put } from '../lib/api.js'

export function useBuddy () {
  return useQuery({
    queryKey: ['buddy', 'current'],
    queryFn: async () => {
      try {
        return await get('/buddies/current')
      } catch (err) {
        if (err.status === 404) return null
        throw err
      }
    }
  })
}

export function useBuddyWorkout (id) {
  return useQuery({
    queryKey: ['buddy', 'workout', id],
    queryFn: () => get(`/buddies/current/workouts/${id}`)
  })
}

export default function useBuddies () {
  const { profile, setProfile } = useAuth()
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const current = useBuddy()
  const optedIn = Boolean(profile?.buddyOptIn)
  const finderEnabled = current.isSuccess && current.data === null && optedIn
  const candidates = useQuery({
    queryKey: ['buddy', 'candidates'],
    queryFn: () => get('/buddies/candidates'),
    enabled: finderEnabled
  })
  const requests = useQuery({
    queryKey: ['buddy', 'requests'],
    queryFn: () => get('/buddies/requests'),
    enabled: finderEnabled
  })

  const refresh = () => qc.invalidateQueries({ queryKey: ['buddy'] })
  const action = useMutation({
    mutationFn: ({ run }) => run(),
    onSuccess: (_data, { successMessage }) => {
      if (successMessage) toast(t(successMessage))
      return refresh()
    },
    onError: (err) => {
      toast(errorText(err, t), 'error')
      if (err.status === 404 || err.status === 409) return refresh()
    }
  })

  // Lock synchronously so a second click cannot start an action before React disables the controls.
  const inFlight = useRef(false)
  async function perform (run, successMessage) {
    if (inFlight.current) return false
    inFlight.current = true
    try {
      await action.mutateAsync({ run, successMessage })
      return true
    } catch {
      return false
    } finally {
      inFlight.current = false
    }
  }

  return {
    current,
    candidates,
    requests,
    optedIn,
    busy: action.isPending,
    optIn: () => perform(async () => setProfile(await put('/profile', { ...profile, buddyOptIn: true }))),
    sendRequest: (userId) => perform(() => post('/buddies/requests', { toUserId: userId }), 'buddy.sent'),
    acceptRequest: (id) => perform(() => post(`/buddies/requests/${id}/accept`)),
    declineRequest: (id) => perform(() => post(`/buddies/requests/${id}/decline`)),
    cancelRequest: (id) => perform(() => del(`/buddies/requests/${id}`)),
    endPair: () => perform(() => del('/buddies/current'), 'buddy.ended')
  }
}
