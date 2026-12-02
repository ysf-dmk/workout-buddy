import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { get, post } from '../lib/api.js'

export function useSuggestions () {
  const query = useQuery({
    queryKey: ['suggestions'],
    queryFn: () => get('/suggestions')
  })

  return { ...query, loading: query.isLoading }
}

export function useSuggestionActions (id) {
  const qc = useQueryClient()

  const mutation = useMutation({
    mutationFn: ({ action, body }) =>
      post(`/suggestions/${id}/${action}`, body),

    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['suggestions'] }),
        qc.invalidateQueries({ queryKey: ['progress'] })
      ])
    }
  })

  return {
    accept: (body = {}) =>
      mutation.mutateAsync({ action: 'accept', body }),

    dismiss: () =>
      mutation.mutateAsync({ action: 'dismiss', body: {} }),

    loading: mutation.isPending,
    error: mutation.error
  }
}
