import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronRight, History, MoreHorizontal, Play, Plus } from 'lucide-react'
import { del, get, put } from '../lib/api.js'
import { exName, useActiveWorkout, useStartWorkout } from '../lib/hooks.js'
import { Confirm, Empty, ErrorState, Field, Loading, PageHead, PlateDot, Sheet, errorText, useToast } from '../components/ui.jsx'

function TemplateMenu ({ tpl, onClose }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const toast = useToast()
  const [mode, setMode] = useState('menu')
  const [name, setName] = useState(tpl.name)
  const [busy, setBusy] = useState(false)
  const run = async (fn) => {
    setBusy(true)
    try { await fn(); qc.invalidateQueries({ queryKey: ['templates'] }); onClose() } catch (err) { toast(errorText(err, t), 'error') } finally { setBusy(false) }
  }
  if (mode === 'delete') {
    return <Confirm title={t('train.deleteTemplate')} body={t('train.deleteTemplateHint')} confirmLabel={t('common.delete')} busy={busy} onClose={onClose} onConfirm={() => run(() => del(`/templates/${tpl.id}`))} />
  }
  return (
    <Sheet title={tpl.name} onClose={onClose}>
      <form className='stack' style={{ '--gap': '16px' }} onSubmit={(e) => { e.preventDefault(); run(() => put(`/templates/${tpl.id}`, { name })) }}>
        <Field label={t('train.templateName')}><input className='input' value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></Field>
        <button className='btn block' disabled={busy || !name.trim()}>{t('common.save')}</button>
        <button type='button' className='btn danger block' onClick={() => setMode('delete')}>{t('common.delete')}</button>
      </form>
    </Sheet>
  )
}

export default function Train () {
  const { t, i18n } = useTranslation()
  const templates = useQuery({ queryKey: ['templates'], queryFn: () => get('/templates') })
  const active = useActiveWorkout()
  const start = useStartWorkout()
  const [menu, setMenu] = useState(null)
  return (
    <div className='page'>
      <PageHead title={t('train.title')}>
        <Link to='/history' className='btn small secondary'><History size={16} aria-hidden /> {t('nav.history')}</Link>
      </PageHead>
      {active.data
        ? (
          <Link to='/workout' className='panel row' style={{ textDecoration: 'none', color: 'inherit', borderColor: 'var(--coral)' }}>
            <span className='icon-btn filled' aria-hidden><Play size={20} /></span>
            <span className='grow stack' style={{ '--gap': '2px' }}><b>{t('train.inProgress')}</b><span className='muted small'>{active.data.name || t('workout.untitled')}</span></span>
            <ChevronRight size={18} aria-hidden />
          </Link>
          )
        : (
          <button className='panel row' style={{ cursor: 'pointer', textAlign: 'left', font: 'inherit' }} onClick={() => start.mutate({})} disabled={start.isPending}>
            <span className='icon-btn filled' aria-hidden style={{ background: 'var(--coral)', boxShadow: 'none', color: 'var(--ink)' }}><Plus size={22} /></span>
            <span className='grow stack' style={{ '--gap': '2px' }}><b>{t('train.empty')}</b><span className='muted small'>{t('train.emptyHint')}</span></span>
          </button>
          )}

      <section className='section' aria-labelledby='tpl'>
        <h2 id='tpl'>{t('train.templates')}</h2>
        {templates.isLoading
          ? <Loading />
          : templates.error
            ? <ErrorState error={templates.error} onRetry={templates.refetch} />
            : templates.data.length === 0
              ? <div className='panel'><Empty>{t('train.noTemplates')}</Empty></div>
              : (
                <ul className='list panel tight'>
                  {templates.data.map((tpl) => (
                    <li key={tpl.id} className='row' style={{ paddingRight: 8 }}>
                      <button className='list-row grow' onClick={() => start.mutate({ templateId: tpl.id })} disabled={start.isPending || !!active.data} aria-label={`${t('common.start')} ${tpl.name}`}>
                        <span className='grow stack' style={{ '--gap': '4px' }}>
                          <span className='title'>{tpl.name}</span>
                          <span className='row wrap muted small' style={{ '--gap': '6px' }}>
                            {tpl.exercises.slice(0, 4).map((e) => <span key={e.exerciseId} className='row' style={{ '--gap': '5px' }}><PlateDot muscle={e.muscleGroup} />{exName(e, i18n.language)}</span>)}
                            {tpl.exercises.length > 4 && <span>+{tpl.exercises.length - 4}</span>}
                          </span>
                        </span>
                        <Play size={18} aria-hidden />
                      </button>
                      <button className='icon-btn' onClick={() => setMenu(tpl)} aria-label={`${t('common.edit')} ${tpl.name}`}><MoreHorizontal size={20} /></button>
                    </li>
                  ))}
                </ul>
                )}
      </section>
      {menu && <TemplateMenu tpl={menu} onClose={() => setMenu(null)} />}
    </div>
  )
}
