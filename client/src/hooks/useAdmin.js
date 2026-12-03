import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { del, get, post, put } from '../lib/api.js'

export default function useAdmin (search = '') {
  const qc = useQueryClient()
  const stats = useQuery({ queryKey: ['admin', 'stats'], queryFn: () => get('/admin/stats') })
  const users = useQuery({ queryKey: ['admin', 'users', search], queryFn: () => get(`/admin/users${search ? `?q=${encodeURIComponent(search)}` : ''}`) })
  const action = useMutation({
    mutationFn: ({ id, operation }) => operation === 'delete' ? del(`/admin/users/${id}`) : post(`/admin/users/${id}/${operation}`),
    onSuccess: (_result, { id, operation }) => {
      qc.setQueriesData({ queryKey: ['admin', 'users'] }, (users) => users?.filter((user) => operation !== 'delete' || user.id !== id).map((user) => user.id === id ? { ...user, status: operation === 'suspend' ? 'suspended' : 'active' } : user))
      return qc.invalidateQueries({ queryKey: ['admin'] })
    }
  })
  return { stats, users, action }
}

// Create, update and delete exercises (admin). Each one refreshes the exercise list when it worked.
export function useExerciseActions () {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: ['exercises'] })
  return {
    save: async (id, body) => {
      if (id) await put(`/exercises/${id}`, body)
      else await post('/exercises', body)
      refresh()
    },
    remove: async (id) => {
      await del(`/exercises/${id}`)
      refresh()
    }
  }
}
