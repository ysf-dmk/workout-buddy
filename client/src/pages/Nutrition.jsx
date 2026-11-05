import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Salad, Search, X } from 'lucide-react'
import { del, get, post } from '../lib/api.js'
import { fmtTime, weekdayNames, weekdayOf } from '../lib/dates.js'
import { fmtNum } from '../lib/units.js'
import { Bars, Ring } from '../components/charts.jsx'
import { Empty, ErrorState, Field, Loading, PageHead, Seg, Sheet, errorText, useToast } from '../components/ui.jsx'

function useDebounced (value, ms = 400) {
  const [v, setV] = useState(value)
  useEffect(() => { const id = setTimeout(() => setV(value), ms); return () => clearTimeout(id) }, [value, ms])
  return v
}

function AddFood ({ onClose }) {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const qc = useQueryClient()
  const toast = useToast()
  const [mode, setMode] = useState('search')
  const [q, setQ] = useState('')
  const term = useDebounced(q.trim())
  const results = useQuery({ queryKey: ['food', term, L], queryFn: () => get(`/nutrition/search?q=${encodeURIComponent(term)}`), enabled: mode === 'search' && term.length >= 2, retry: false, staleTime: 600000 })
  const [picked, setPicked] = useState(null)
  const [grams, setGrams] = useState('100')
  const [manual, setManual] = useState({ foodName: '', quantityG: '100', calories: '', proteinG: '', carbsG: '', fatG: '' })
  const [busy, setBusy] = useState(false)

  const save = async (body) => {
    setBusy(true)
    try {
      await post('/meals', body)
      qc.invalidateQueries({ queryKey: ['nutrition'] })
      toast(t('nutrition.logged'))
      onClose()
    } catch (err) { toast(errorText(err, t), 'error'); setBusy(false) }
  }
  const g = Number(grams) || 0
  const scaled = picked && {
    calories: Math.round(picked.per100g.calories * g / 100),
    proteinG: Math.round(picked.per100g.proteinG * g) / 100,
    carbsG: Math.round(picked.per100g.carbsG * g) / 100,
    fatG: Math.round(picked.per100g.fatG * g) / 100
  }
  const num = (v) => Number(String(v).replace(',', '.')) || 0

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

export default function Nutrition () {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const qc = useQueryClient()
  const toast = useToast()
  const day = useQuery({ queryKey: ['nutrition', 'day'], queryFn: () => get('/nutrition/day') })
  const week = useQuery({ queryKey: ['nutrition', 'week'], queryFn: () => get('/nutrition/week') })
  const [adding, setAdding] = useState(false)
  if (day.isLoading) return <Loading />
  if (day.error) return <ErrorState error={day.error} onRetry={day.refetch} />
  const { totals, target, meals } = day.data
  const names = weekdayNames(L, 'narrow')
  const remove = async (id) => {
    try { await del(`/meals/${id}`); qc.invalidateQueries({ queryKey: ['nutrition'] }) } catch (err) { toast(errorText(err, t), 'error') }
  }
  const kcalP = totals.proteinG * 4 + totals.carbsG * 4 + totals.fatG * 9 || 1
  return (
    <div className='page'>
      <PageHead title={t('nutrition.title')}>
        <button className='btn small' onClick={() => setAdding(true)}><Plus size={16} aria-hidden /> {t('common.add')}</button>
      </PageHead>
      <section className='panel row' style={{ '--gap': '20px', alignItems: 'center' }} aria-label={t('nutrition.today')}>
        <Ring value={totals.calories} max={target || totals.calories || 1} size={128} stroke={13}>
          <span><b className='num' style={{ fontSize: '1.6rem', fontStretch: '120%' }}>{fmtNum(totals.calories, L, 0)}</b><br /><span className='muted tiny'>{target ? t('nutrition.target', { count: target }) : t('common.kcal')}</span></span>
        </Ring>
        <div className='macro-bars grow'>
          {[['proteinG', '#2f6fed', 4], ['carbsG', '#f2b600', 4], ['fatG', '#e5484d', 9]].map(([k, c, f]) => (
            <div key={k} className='macro'>
              <span>{t(`nutrition.${k.replace('G', '')}`)}</span>
              <span className='track'><span className='fill' style={{ display: 'block', width: `${Math.min(100, (totals[k] * f / kcalP) * 100)}%`, background: c }} /></span>
              <span className='num'>{fmtNum(totals[k], L, 0)} g</span>
            </div>
          ))}
        </div>
      </section>

      <section className='section' aria-labelledby='meals'>
        <h2 id='meals'>{t('nutrition.today')}</h2>
        {meals.length === 0
          ? <div className='panel'><Empty icon={Salad} action={<button className='btn' onClick={() => setAdding(true)}>{t('nutrition.addFood')}</button>}>{t('nutrition.empty')}</Empty></div>
          : (
            <ul className='list panel tight'>
              {meals.map((m) => (
                <li key={m.id} className='row' style={{ padding: '10px 8px 10px 18px' }}>
                  <span className='grow stack' style={{ '--gap': '0' }}>
                    <span className='title'>{m.foodName}</span>
                    <span className='muted small'>{fmtTime(m.eatenAt, L)}, {fmtNum(m.quantityG, L, 0)} g</span>
                  </span>
                  <span className='num' style={{ fontWeight: 700 }}>{m.calories} <span className='muted small'>{t('common.kcal')}</span></span>
                  <button className='icon-btn' onClick={() => remove(m.id)} aria-label={`${t('common.remove')} ${m.foodName}`}><X size={18} /></button>
                </li>
              ))}
            </ul>
            )}
      </section>

      {week.data && (
        <section className='panel stack' aria-labelledby='wk'>
          <h2 id='wk'>{t('nutrition.week')}</h2>
          <Bars values={week.data.map((d) => d.calories)} labels={week.data.map((d) => names[weekdayOf(d.date)])} highlight={6} target={target} format={(v) => `${v} kcal`} />
        </section>
      )}
      {adding && <AddFood onClose={() => setAdding(false)} />}
    </div>
  )
}
