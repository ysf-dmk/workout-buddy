import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Salad } from 'lucide-react'
import { weekdayNames, weekdayOf } from '../lib/dates.js'
import { fmtNum } from '../lib/units.js'
import useMeals from '../hooks/useMeals.js'
import { Bars, Ring } from '../components/charts.jsx'
import AddFood from '../components/AddFood.jsx'
import MealRow from '../components/MealRow.jsx'
import { Empty, ErrorState, Loading, PageHead } from '../components/ui.jsx'

export default function Nutrition () {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const { day, week, remove } = useMeals()
  const [adding, setAdding] = useState(false)
  if (day.isLoading) return <Loading />
  if (day.error) return <ErrorState error={day.error} onRetry={day.refetch} />
  const { totals, target, meals } = day.data
  const names = weekdayNames(L, 'narrow')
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
              {meals.map((m) => <MealRow key={m.id} meal={m} onRemove={remove} />)}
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
