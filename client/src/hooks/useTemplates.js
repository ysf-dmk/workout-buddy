import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { del, get, put } from '../lib/api.js'
import { errorText, useToast } from '../components/ui.jsx'

// Workout templates: the list, plus rename and delete.
// rename() and remove() resolve to true when it worked, false when it failed (the error is already toasted).
export default function useTemplates () {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const toast = useToast()
  const query = useQuery({ queryKey: ['templates'], queryFn: () => get('/templates') })
  const refresh = () => qc.invalidateQueries({ queryKey: ['templates'] })
  const fail = (err) => toast(errorText(err, t), 'error')

  const renameMutation = useMutation({ mutationFn: ({ id, name }) => put(`/templates/${id}`, { name }), onSuccess: refresh, onError: fail })
  const removeMutation = useMutation({ mutationFn: (id) => del(`/templates/${id}`), onSuccess: refresh, onError: fail })

  const attempt = async (mutation, arg) => {
    try { await mutation.mutateAsync(arg); return true } catch { return false }
  }

  return {
    templates: query.data,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    busy: renameMutation.isPending || removeMutation.isPending,
    rename: (id, name) => attempt(renameMutation, { id, name }),
    remove: (id) => attempt(removeMutation, id)
  }
}
