const loc = (l) => (l === 'fr' ? 'fr-FR' : 'en-GB')

export const fmtDate = (d, l, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Intl.DateTimeFormat(loc(l), opts).format(new Date(d))

export const fmtTime = (d, l) => new Intl.DateTimeFormat(loc(l), { hour: '2-digit', minute: '2-digit' }).format(new Date(d))

export const fmtDay = (iso, l, opts = { weekday: 'long', day: 'numeric', month: 'long' }) =>
  new Intl.DateTimeFormat(loc(l), { ...opts, timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`))

export function relative (d, l) {
  const diff = (Date.now() - new Date(d).getTime()) / 1000
  const rtf = new Intl.RelativeTimeFormat(loc(l), { numeric: 'auto' })
  if (diff < 60) return rtf.format(0, 'second')
  if (diff < 3600) return rtf.format(-Math.round(diff / 60), 'minute')
  if (diff < 86400) return rtf.format(-Math.round(diff / 3600), 'hour')
  if (diff < 7 * 86400) return rtf.format(-Math.round(diff / 86400), 'day')
  return fmtDate(d, l)
}

export const weekdayNames = (l, style = 'short') =>
  [0, 1, 2, 3, 4, 5, 6].map((i) => new Intl.DateTimeFormat(loc(l), { weekday: style, timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 10, 1 + i, 12))))

export const addDays = (iso, n) => {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export const weekdayOf = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay()
