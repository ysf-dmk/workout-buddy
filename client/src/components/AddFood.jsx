import PropTypes from 'prop-types'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { fmtNum } from '../lib/units.js'
import { useAddMeal, useFoodSearch } from '../hooks/useMeals.js'
import { Field, Loading, Seg, Sheet, errorText } from './ui.jsx'

const num = (v) => Number(String(v).replace(',', '.')) || 0

// Sheet to log a meal: search the food database, or type the values by hand.
export default function AddFood ({ onClose }) {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const [mode, setMode] = useState('search')
  const [q, setQ] = useState('')
  const results = useFoodSearch(q, mode === 'search')
  const [picked, setPicked] = useState(null)
  const [grams, setGrams] = useState('100')
  const [manual, setManual] = useState({ foodName: '', quantityG: '100', calories: '', proteinG: '', carbsG: '', fatG: '' })
  const { save, busy } = useAddMeal(onClose)

  const g = Number(grams) || 0
  const scaled = picked && {
    calories: Math.round(picked.per100g.calories * g / 100),
    proteinG: Math.round(picked.per100g.proteinG * g) / 100,
    carbsG: Math.round(picked.per100g.carbsG * g) / 100,
    fatG: Math.round(picked.per100g.fatG * g) / 100
  }

  return (
    <Sheet title={t('nutrition.addFood')} onClose={onClose}>
      <div className='stack' style={{ '--gap': '16px' }}>
        <Seg label={t('nutrition.addFood')} value={mode} onChange={(m) => { setMode(m); setPicked(null) }} options={[{ value: 'search', label: t('common.search') }, { value: 'manual', label: t('nutrition.manual') }]} />
        {mode === 'search' && !picked && (
          <>
            <label className='row' style={{ position: 'relative' }}>
              <Search size={18} style={{ position: 'absolute', left: 14 }} aria-hidden />
              <input className='input' style={{ paddingLeft: 42 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('nutrition.searchPlaceholder')} aria-label={t('nutrition.searchPlaceholder')} />
            </label>
            <p className='muted tiny'>{t('nutrition.searchHint')}</p>
            {results.isFetching && <Loading />}
            {results.error && <div className='form-error' role='alert'>{errorText(results.error, t)}</div>}
            {results.data && !results.isFetching && (results.data.length === 0
              ? <p className='muted'>{t('nutrition.noResults')}</p>
              : (
                <ul className='list'>
                  {results.data.map((f) => (
                    <li key={f.code}>
                      <button className='list-row' style={{ padding: '12px 4px' }} onClick={() => setPicked(f)}>
                        <span className='grow stack' style={{ '--gap': '0' }}>
                          <span className='title'>{f.name}</span>
                          {f.brand && <span className='muted small'>{f.brand}</span>}
                        </span>
                        <span className='num small'>{f.per100g.calories} {t('common.kcal')} <span className='muted'>/ 100 g</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
                ))}
          </>
        )}
        {mode === 'search' && picked && (
          <form className='stack' style={{ '--gap': '16px' }} onSubmit={(e) => { e.preventDefault(); save({ foodName: picked.brand ? `${picked.name} (${picked.brand})` : picked.name, quantityG: g, ...scaled }) }}>
            <div className='row'>
              <div className='grow'><h3>{picked.name}</h3><p className='muted small'>{picked.per100g.calories} {t('common.kcal')} {t('nutrition.per100')}</p></div>
              <button type='button' className='btn small ghost' onClick={() => setPicked(null)}>{t('common.back')}</button>
            </div>
            <Field label={t('nutrition.quantity')}><input className='input' inputMode='decimal' value={grams} onChange={(e) => setGrams(e.target.value.replace(',', '.'))} /></Field>
            <div className='stat-row' style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
              <div className='stat'><b>{scaled.calories}</b><span>{t('common.kcal')}</span></div>
              <div className='stat'><b>{fmtNum(scaled.proteinG, L)}</b><span>{t('nutrition.protein')}</span></div>
              <div className='stat'><b>{fmtNum(scaled.carbsG, L)}</b><span>{t('nutrition.carbs')}</span></div>
              <div className='stat'><b>{fmtNum(scaled.fatG, L)}</b><span>{t('nutrition.fat')}</span></div>
            </div>
            <button className='btn block' disabled={busy || g <= 0}>{t('common.add')}</button>
          </form>
        )}
        {mode === 'manual' && (
          <form className='stack' style={{ '--gap': '14px' }} onSubmit={(e) => {
            e.preventDefault()
            save({ foodName: manual.foodName.trim(), quantityG: num(manual.quantityG), calories: Math.round(num(manual.calories)), proteinG: num(manual.proteinG), carbsG: num(manual.carbsG), fatG: num(manual.fatG) })
          }}>
            <Field label={t('nutrition.foodName')}><input className='input' value={manual.foodName} onChange={(e) => setManual({ ...manual, foodName: e.target.value })} maxLength={120} /></Field>
            <div className='row'>
              <Field label={t('nutrition.quantity')}><input className='input' inputMode='decimal' value={manual.quantityG} onChange={(e) => setManual({ ...manual, quantityG: e.target.value })} /></Field>
              <Field label={`${t('nutrition.calories')} (${t('common.kcal')})`}><input className='input' inputMode='numeric' value={manual.calories} onChange={(e) => setManual({ ...manual, calories: e.target.value })} /></Field>
            </div>
            <div className='row'>
              {['proteinG', 'carbsG', 'fatG'].map((k) => (
                <Field key={k} label={`${t(`nutrition.${k.replace('G', '')}`)} (g)`}><input className='input' inputMode='decimal' value={manual[k]} onChange={(e) => setManual({ ...manual, [k]: e.target.value })} /></Field>
              ))}
            </div>
            <button className='btn block' disabled={busy || !manual.foodName.trim() || !num(manual.quantityG) || manual.calories === ''}>{t('common.add')}</button>
          </form>
        )}
      </div>
    </Sheet>
  )
}

AddFood.propTypes = {
  onClose: PropTypes.func.isRequired
}
