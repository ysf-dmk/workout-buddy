import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { del, get, post } from '../lib/api.js'
import { errorText, useToast } from '../components/ui.jsx'

function useDebounced (value, ms = 400) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}

// Nutrition page: today's meals and totals, the weekly calories, and removing a meal.
export default function useMeals () {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const toast = useToast()
  const day = useQuery({ queryKey: ['nutrition', 'day'], queryFn: () => get('/nutrition/day') })
  const week = useQuery({ queryKey: ['nutrition', 'week'], queryFn: () => get('/nutrition/week') })
  const removeMutation = useMutation({
    mutationFn: (id) => del(`/meals/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['nutrition'] }),
    onError: (err) => toast(errorText(err, t), 'error')
  })
  return { day, week, remove: (id) => removeMutation.mutate(id) }
}

// Food database search, debounced. Only runs when enabled and the text has 2+ characters.
export function useFoodSearch (text, enabled) {
  const { i18n } = useTranslation()
  const term = useDebounced(text.trim())
  return useQuery({
    queryKey: ['food', term, i18n.language],
    queryFn: () => get(`/nutrition/search?q=${encodeURIComponent(term)}`),
    enabled: enabled && term.length >= 2,
    retry: false,
    staleTime: 600000
  })
}

// Logs a meal. onSaved runs after it worked.
export function useAddMeal (onSaved) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const toast = useToast()
  const mutation = useMutation({
    mutationFn: (body) => post('/meals', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['nutrition'] })
      toast(t('nutrition.logged'))
      onSaved()
    },
    onError: (err) => toast(errorText(err, t), 'error')
  })
  return { save: (body) => mutation.mutate(body), busy: mutation.isPending }
}
