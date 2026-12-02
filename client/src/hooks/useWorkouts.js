import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { get, post, put, del } from '../lib/api.js'

export function useWorkouts () {
  const query = useQuery({
    queryKey: ['workouts'],
    queryFn: () => get('/workouts?limit=100')
  })

  return { ...query, loading: query.isLoading }
}

export function useWorkoutDetail (id, enabled = true) {
  const query = useQuery({
    queryKey: ['workout', id],
    queryFn: () => get(`/workouts/${id}`),
    enabled: Boolean(id) && enabled
  })

  return { ...query, loading: query.isLoading }
}

export function useWorkoutSets (workoutId) {
  const qc = useQueryClient()

  const mutation = useMutation({
    mutationFn: (operation) => operation(),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({
          queryKey: ['workout', 'active']
        }),
        qc.invalidateQueries({
          queryKey: ['workout', workoutId]
        })
      ])
    }
  })

  return {
    addSet: (exerciseId, body) =>
      mutation.mutateAsync(() =>
        post(`/workouts/${workoutId}/exercises/${exerciseId}/sets`, body)
      ),

    editSet: (setId, body) =>
      mutation.mutateAsync(() =>
        put(`/workouts/${workoutId}/sets/${setId}`, body)
      ),

    deleteSet: (setId) =>
      mutation.mutateAsync(() =>
        del(`/workouts/${workoutId}/sets/${setId}`)
      ),

    removeExercise: (exerciseId) =>
      mutation.mutateAsync(() =>
        del(`/workouts/${workoutId}/exercises/${exerciseId}`)
      ),

    loading: mutation.isPending,
    error: mutation.error
  }
}


export function useDeleteWorkout () {
  const qc = useQueryClient()

  const mutation = useMutation({
    mutationFn: (id) => del(`/workouts/${id}`),
    onSuccess: async (_, id) => {
      qc.setQueryData(['workouts'], (previous) =>
        Array.isArray(previous)
          ? previous.filter((workout) => workout.id !== id)
          : previous
      )

      await Promise.all([
        qc.invalidateQueries({ queryKey: ['workouts'] }),
        qc.invalidateQueries({ queryKey: ['progress'] }),
        qc.invalidateQueries({ queryKey: ['summary'] }),
        qc.invalidateQueries({ queryKey: ['suggestions'] })
      ])
    }
  })

  return {
    deleteWorkout: mutation.mutateAsync,
    loading: mutation.isPending,
    error: mutation.error
  }
}

export function useSaveWorkoutTemplate () {
  const qc = useQueryClient()

  const mutation = useMutation({
    mutationFn: ({ id, name }) =>
      post(`/templates/from-workout/${id}`, { name }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['templates'] })
  })

  return {
    saveTemplate: mutation.mutateAsync,
    loading: mutation.isPending,
    error: mutation.error
  }
}


export { useActiveWorkout } from '../lib/hooks.js'

export function useActiveWorkoutActions (workoutId) {
  const qc = useQueryClient()

  const mutation = useMutation({
    mutationFn: (operation) => operation()
  })

  return {
    addExercise: (exerciseId) =>
      mutation.mutateAsync(async () => {
        const updated = await post(`/workouts/${workoutId}/exercises`, { exerciseId })
        qc.setQueryData(['workout', 'active'], updated)
        return updated
      }),

    renameWorkout: (name) =>
      mutation.mutateAsync(async () => {
        const updated = await put(`/workouts/${workoutId}`, {
          name: name.trim() || null
        })
        await qc.invalidateQueries({ queryKey: ['workout', 'active'] })
        return updated
      }),

    finishWorkout: ({ name, previousName, shared }) =>
      mutation.mutateAsync(async () => {
        if (name !== previousName) {
          await put(`/workouts/${workoutId}`, {
            name: name.trim() || null
          })
        }
        return post(`/workouts/${workoutId}/finish`, { shared })
      }),

    discardWorkout: () =>
      mutation.mutateAsync(() => del(`/workouts/${workoutId}`)),

    clearActiveWorkout: () => {
      qc.setQueryData(['workout', 'active'], null)
      void qc.invalidateQueries()
    },

    loading: mutation.isPending,
    error: mutation.error
  }
}
