import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { MoreHorizontal, Play } from 'lucide-react'
import { exName } from '../lib/hooks.js'
import { PlateDot } from './ui.jsx'
import { templateShape } from './shapes.js'

// One row of the templates list: tap to start a workout from it, or open its menu.
export default function TemplateRow ({ template, startDisabled, onStart, onEdit }) {
  const { t, i18n } = useTranslation()
  const { name, exercises } = template
  return (
    <li className='row' style={{ paddingRight: 8 }}>
      <button className='list-row grow' onClick={() => onStart(template)} disabled={startDisabled} aria-label={`${t('common.start')} ${name}`}>
        <span className='grow stack' style={{ '--gap': '4px' }}>
          <span className='title'>{name}</span>
          <span className='row wrap muted small' style={{ '--gap': '6px' }}>
            {exercises.slice(0, 4).map((e) => <span key={e.exerciseId} className='row' style={{ '--gap': '5px' }}><PlateDot muscle={e.muscleGroup} />{exName(e, i18n.language)}</span>)}
            {exercises.length > 4 && <span>+{exercises.length - 4}</span>}
          </span>
        </span>
        <Play size={18} aria-hidden />
      </button>
      <button className='icon-btn' onClick={() => onEdit(template)} aria-label={`${t('common.edit')} ${name}`}><MoreHorizontal size={20} /></button>
    </li>
  )
}

TemplateRow.propTypes = {
  template: templateShape.isRequired,
  startDisabled: PropTypes.bool,
  onStart: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired
}
