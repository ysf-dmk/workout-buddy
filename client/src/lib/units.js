const LB = 2.2046226218

export const toDisplay = (kg, units) => {
  if (kg == null) return null
  if (units === 'imperial') return Math.round(kg * LB * 2) / 2
  return Math.round(kg * 100) / 100
}

export const fromDisplay = (value, units) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return units === 'imperial' ? Math.round((n / LB) * 100) / 100 : n
}

export const unitLabel = (units) => (units === 'imperial' ? 'lb' : 'kg')

export const fmtNum = (n, locale, digits = 1) =>
  new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: digits }).format(n)

export const fmtWeight = (kg, units, locale) => `${fmtNum(toDisplay(kg, units), locale)} ${unitLabel(units)}`

export const fmtVolume = (kg, units, locale) => {
  const v = toDisplay(kg, units)
  return `${fmtNum(v >= 10000 ? v / 1000 : v, locale, v >= 10000 ? 1 : 0)}${v >= 10000 ? 'k' : ''} ${unitLabel(units)}`
}
