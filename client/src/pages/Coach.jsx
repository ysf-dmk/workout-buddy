import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Send, Trash2 } from 'lucide-react'
import { del, get, post } from '../lib/api.js'
import { Confirm, ErrorState, Loading, PageHead, errorText } from '../components/ui.jsx'

export default function Coach () {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['coach'], queryFn: () => get('/coach/messages') })
  const [text, setText] = useState('')
  const [pending, setPending] = useState(null)
  const [error, setError] = useState(null)
  const [clearing, setClearing] = useState(false)
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [q.data, pending])

  const send = async (content) => {
    const msg = content.trim()
    if (!msg || pending) return
    setPending(msg)
    setText('')
    setError(null)
    try {
      const added = await post('/coach/messages', { content: msg })
      qc.setQueryData(['coach'], (old) => [...(old || []), ...added])
    } catch (err) {
      setError(err)
      setText(msg)
    } finally { setPending(null) }
  }

  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />
  const messages = q.data
  const prompts = t('coach.prompts', { returnObjects: true })
  return (
    <div className='page'>
      <PageHead title={t('coach.title')}>
        {messages.length > 0 && <button className='icon-btn' onClick={() => setClearing(true)} aria-label={t('coach.clear')}><Trash2 size={20} /></button>}
      </PageHead>
      {messages.length === 0 && !pending && (
        <div className='stack' style={{ '--gap': '14px' }}>
          <p className='muted'>{t('coach.intro')}</p>
          <div className='chips'>
            {prompts.map((p) => <button key={p} className='chip' onClick={() => send(p)}>{p}</button>)}
          </div>
        </div>
      )}
      <div className='chat' aria-live='polite'>
        {messages.map((m) => <div key={m.id} className={`bubble ${m.role}`}>{m.content}</div>)}
        {pending && <><div className='bubble user'>{pending}</div><div className='bubble assistant muted'>{t('coach.thinking')}</div></>}
        <div ref={end} />
      </div>
      {error && <div className='form-error' role='alert'>{errorText(error, t)}</div>}
      <p className='muted tiny'>{t('coach.disclaimer')}</p>
      <form className='composer' onSubmit={(e) => { e.preventDefault(); send(text) }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('coach.placeholder')} aria-label={t('coach.placeholder')} maxLength={1000} />
        <button className='btn' style={{ width: 48, padding: 0, minHeight: 44 }} disabled={!text.trim() || !!pending} aria-label={t('coach.send')}><Send size={18} /></button>
      </form>
      {clearing && <Confirm title={t('coach.clear')} body={t('coach.clearConfirm')} confirmLabel={t('common.delete')} onClose={() => setClearing(false)}
        onConfirm={async () => { await del('/coach/messages'); qc.setQueryData(['coach'], []); setClearing(false) }} />}
    </div>
  )
}
