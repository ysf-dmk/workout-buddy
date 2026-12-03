import PropTypes from 'prop-types'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Confirm, Field, Sheet } from './ui.jsx'
import { templateShape } from './shapes.js'

// Rename or delete a template. The parent owns the actions (see useTemplates).
export default function TemplateMenu ({ template, busy, onRename, onDelete, onClose }) {
  const { t } = useTranslation()
  const [mode, setMode] = useState('menu')
  const [name, setName] = useState(template.name)

  if (mode === 'delete') {
    return <Confirm title={t('train.deleteTemplate')} body={t('train.deleteTemplateHint')} confirmLabel={t('common.delete')} busy={busy} onClose={onClose} onConfirm={() => onDelete(template.id)} />
  }
  return (
    <Sheet title={template.name} onClose={onClose}>
      <form className='stack' style={{ '--gap': '16px' }} onSubmit={(e) => { e.preventDefault(); onRename(template.id, name) }}>
        <Field label={t('train.templateName')}><input className='input' value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></Field>
        <button className='btn block' disabled={busy || !name.trim()}>{t('common.save')}</button>
        <button type='button' className='btn danger block' onClick={() => setMode('delete')}>{t('common.delete')}</button>
      </form>
    </Sheet>
  )
}

TemplateMenu.propTypes = {
  template: templateShape.isRequired,
  busy: PropTypes.bool,
  onRename: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired
}
