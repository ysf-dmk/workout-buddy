import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Send, Trash2 } from 'lucide-react'
import useCoach from '../hooks/useCoach.js'
import ChatBubble from '../components/ChatBubble.jsx'
import { Confirm, ErrorState, Loading, PageHead, errorText } from '../components/ui.jsx'

export default function Coach () {
  const { t } = useTranslation()
  const { messages, isLoading, error, refetch, pending, sendError, send, clear } = useCoach()
  const [text, setText] = useState('')
  const [clearing, setClearing] = useState(false)
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages, pending])

  const submit = async (content) => {
    const msg = content.trim()
    if (!msg || pending) return
    setText('')
    if (!(await send(msg))) setText(msg)
  }

  if (isLoading) return <Loading />
  if (error) return <ErrorState error={error} onRetry={refetch} />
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
            {prompts.map((p) => <button key={p} className='chip' onClick={() => submit(p)}>{p}</button>)}
          </div>
        </div>
      )}
      <div className='chat' aria-live='polite'>
        {messages.map((m) => <ChatBubble key={m.id} role={m.role}>{m.content}</ChatBubble>)}
        {pending && <><ChatBubble role='user'>{pending}</ChatBubble><ChatBubble role='assistant' muted>{t('coach.thinking')}</ChatBubble></>}
        <div ref={end} />
      </div>
      {sendError && <div className='form-error' role='alert'>{errorText(sendError, t)}</div>}
      <p className='muted tiny'>{t('coach.disclaimer')}</p>
      <form className='composer' onSubmit={(e) => { e.preventDefault(); submit(text) }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('coach.placeholder')} aria-label={t('coach.placeholder')} maxLength={1000} />
        <button className='btn' style={{ width: 48, padding: 0, minHeight: 44 }} disabled={!text.trim() || !!pending} aria-label={t('coach.send')}><Send size={18} /></button>
      </form>
      {clearing && <Confirm title={t('coach.clear')} body={t('coach.clearConfirm')} confirmLabel={t('common.delete')} onClose={() => setClearing(false)}
        onConfirm={async () => { await clear(); setClearing(false) }} />}
    </div>
  )
}
