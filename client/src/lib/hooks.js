import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { get, post } from './api.js'
import { useToast, errorText } from '../components/ui.jsx'

export { default as useExercises, exName } from '../hooks/useExercises.js'
export { useBuddy } from '../hooks/useBuddies.js'

const or404 = (fn) => async () => {
  try { return await fn() } catch (err) { if (err.status === 404) return null; throw err }
}

export const useActiveWorkout = () => useQuery({ queryKey: ['workout', 'active'], queryFn: or404(() => get('/workouts/active')) })
export const useSummary = () => useQuery({ queryKey: ['summary'], queryFn: () => get('/progress/summary') })
export const useSuggestions = () => useQuery({ queryKey: ['suggestions'], queryFn: () => get('/suggestions') })

export function useStartWorkout () {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const toast = useToast()
  const { t } = useTranslation()
  return useMutation({
    mutationFn: (body = {}) => post('/workouts', body),
    onSuccess: (w) => { qc.setQueryData(['workout', 'active'], w); navigate('/workout') },
    onError: (err) => { if (err.status === 409) navigate('/workout'); else toast(errorText(err, t), 'error') }
  })
}
