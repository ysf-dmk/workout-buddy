import { useQuery } from '@tanstack/react-query'
import { get } from '../lib/api.js'

export function useProgress () {
  const query = useQuery({
    queryKey: ['progress', 'exercises'],
    queryFn: () => get('/progress/exercises')
  })

  return { ...query, loading: query.isLoading }
}

export function useExerciseProgress (exerciseId) {
  const query = useQuery({
    queryKey: ['progress', 'exercise', exerciseId],
    queryFn: () => get(`/progress/exercises/${exerciseId}`),
    enabled: Boolean(exerciseId)
  })

  return { ...query, loading: query.isLoading }
}

export function useProgressSummary () {
  const query = useQuery({
    queryKey: ['summary'],
    queryFn: () => get('/progress/summary')
  })

  return { ...query, loading: query.isLoading }
}
