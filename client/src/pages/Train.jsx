import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronRight, History, Play, Plus } from 'lucide-react'
import { useActiveWorkout, useStartWorkout } from '../lib/hooks.js'
import useTemplates from '../hooks/useTemplates.js'
import TemplateRow from '../components/TemplateRow.jsx'
import TemplateMenu from '../components/TemplateMenu.jsx'
import { Empty, ErrorState, Loading, PageHead } from '../components/ui.jsx'

export default function Train () {
  const { t } = useTranslation()
  const { templates, isLoading, error, refetch, busy, rename, remove } = useTemplates()
  const active = useActiveWorkout()
  const start = useStartWorkout()
  const [menu, setMenu] = useState(null)

  const renameAndClose = async (id, name) => { if (await rename(id, name)) setMenu(null) }
  const removeAndClose = async (id) => { if (await remove(id)) setMenu(null) }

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
        {isLoading
          ? <Loading />
          : error
            ? <ErrorState error={error} onRetry={refetch} />
            : templates.length === 0
              ? <div className='panel'><Empty>{t('train.noTemplates')}</Empty></div>
              : (
                <ul className='list panel tight'>
                  {templates.map((tpl) => (
                    <TemplateRow key={tpl.id} template={tpl} startDisabled={start.isPending || !!active.data} onStart={(x) => start.mutate({ templateId: x.id })} onEdit={setMenu} />
                  ))}
                </ul>
                )}
      </section>
      {menu && <TemplateMenu template={menu} busy={busy} onRename={renameAndClose} onDelete={removeAndClose} onClose={() => setMenu(null)} />}
    </div>
  )
}
