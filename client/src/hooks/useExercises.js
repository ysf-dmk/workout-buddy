import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, post } from '../lib/api.js'

export const exName = (exercise, language) => (language === 'fr' && exercise.nameFr) || exercise.name

export default function useExercises () {
  return useQuery({
    queryKey: ['exercises'],
    queryFn: () => get('/exercises'),
    staleTime: 5 * 60000
  })
}

export function useFilteredExercises ({ search, muscle, equipment, language }) {
  const query = useExercises()
  const { data } = query
  const list = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return (data || [])
      .filter((exercise) => (!muscle || exercise.muscleGroup === muscle) &&
        (!equipment || exercise.equipment === equipment) &&
        (!needle || exercise.name.toLowerCase().includes(needle) || (exercise.nameFr || '').toLowerCase().includes(needle)))
      .sort((a, b) => exName(a, language).localeCompare(exName(b, language)))
  }, [data, search, muscle, equipment, language])
  return { list, isLoading: query.isLoading, error: query.error, refetch: query.refetch }
}

export function useExercise (id) {
  return useQuery({ queryKey: ['exercise', id], queryFn: () => get(`/exercises/${id}`) })
}

export function useAddExerciseToWorkout () {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ workoutId, exerciseId }) => post(`/workouts/${workoutId}/exercises`, { exerciseId }),
    onSuccess: (workout) => { qc.setQueryData(['workout', 'active'], workout) }
  })
}
