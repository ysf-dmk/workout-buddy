import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { del, get, post, put } from '../lib/api.js'

export default function useNotifications (settingsOnly = false) {
  const qc = useQueryClient()
  const list = useQuery({ queryKey: ['notifications'], queryFn: () => get('/notifications'), enabled: !settingsOnly })
  const settings = useQuery({ queryKey: ['notifications', 'settings'], queryFn: () => get('/notifications/settings'), enabled: settingsOnly })
  const action = useMutation({
    mutationFn: ({ operation, id }) => operation === 'delete' ? del(`/notifications/${id}`) : post(operation === 'read-all' ? '/notifications/read-all' : `/notifications/${id}/read`),
    onSuccess: (_result, { operation, id }) => {
      qc.setQueryData(['notifications'], (data) => {
        if (!data) return data
        const items = data.items.filter((item) => operation !== 'delete' || item.id !== id).map((item) => operation === 'read-all' || (operation === 'read' && item.id === id) ? { ...item, read: true } : item)
        return { ...data, items, unread: items.filter((item) => !item.read).length }
      })
      return qc.invalidateQueries({ queryKey: ['notifications'], exact: true })
    }
  })
  const saveSettings = useMutation({ mutationFn: (body) => put('/notifications/settings', body), onSuccess: (saved) => qc.setQueryData(['notifications', 'settings'], saved) })
  return { list, settings, action, saveSettings }
}

// Number of unread notifications, refreshed every minute (used by the nav bar and the Today / More pages).
export function useUnread () {
  const { data } = useQuery({ queryKey: ['notifications'], queryFn: () => get('/notifications'), refetchInterval: 60000 })
  return data?.unread || 0
}
