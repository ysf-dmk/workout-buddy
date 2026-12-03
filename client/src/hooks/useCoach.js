import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { del, get, post } from '../lib/api.js'

// The coach chat: messages, sending a message, clearing the conversation.
// send() resolves to true when the reply arrived, false when it failed (see sendError).
export default function useCoach () {
  const qc = useQueryClient()
  const query = useQuery({ queryKey: ['coach'], queryFn: () => get('/coach/messages') })
  const [pending, setPending] = useState(null)
  const [sendError, setSendError] = useState(null)

  const send = async (content) => {
    const msg = content.trim()
    if (!msg || pending) return false
    setPending(msg)
    setSendError(null)
    try {
      const added = await post('/coach/messages', { content: msg })
      qc.setQueryData(['coach'], (old) => [...(old || []), ...added])
      return true
    } catch (err) {
      setSendError(err)
      return false
    } finally {
      setPending(null)
    }
  }

  const clear = async () => {
    await del('/coach/messages')
    qc.setQueryData(['coach'], [])
  }

  return {
    messages: query.data,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    pending,
    sendError,
    send,
    clear
  }
}
