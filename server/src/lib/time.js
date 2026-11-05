export function localDate (date, timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

export function localMinutes (date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date)
  const hour = Number(parts.find((p) => p.type === 'hour').value)
  const minute = Number(parts.find((p) => p.type === 'minute').value)
  return hour * 60 + minute
}

export function addDays (isoDate, days) {
  const d = new Date(`${isoDate}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function weekday (isoDate) {
  return new Date(`${isoDate}T12:00:00Z`).getUTCDay()
}

export function timeToMinutes (value) {
  const [h, m] = String(value).split(':').map(Number)
  return h * 60 + m
}

export function isInQuietHours (minutes, quietStart, quietEnd) {
  const start = timeToMinutes(quietStart)
  const end = timeToMinutes(quietEnd)
  if (start === end) return false
  return start < end ? minutes >= start && minutes < end : minutes >= start || minutes < end
}

export function minutesUntil (minutes, target) {
  return (timeToMinutes(target) - minutes + 1440) % 1440
}
