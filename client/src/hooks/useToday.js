import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { get } from '../lib/api.js'
import { useActiveWorkout, useBuddy, useStartWorkout, useSuggestions, useSummary } from '../lib/hooks.js'

// The plate animation flag set after a finished workout (read once, then cleared).
function useFreshPlate () {
  const [fresh] = useState(() => {
    try {
      const v = sessionStorage.getItem('wb_fresh')
      sessionStorage.removeItem('wb_fresh')
      return v
    } catch {
      return null
    }
  })
  return fresh
}

// Everything the Today page shows.
export default function useToday () {
  return {
    summary: useSummary(),
    active: useActiveWorkout(),
    suggestions: useSuggestions(),
    buddy: useBuddy(),
    food: useQuery({ queryKey: ['nutrition', 'day'], queryFn: () => get('/nutrition/day') }),
    exercises: useQuery({ queryKey: ['progress', 'exercises'], queryFn: () => get('/progress/exercises') }),
    start: useStartWorkout(),
    fresh: useFreshPlate()
  }
}
