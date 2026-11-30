// Pure helpers for account creation. No database, no HTTP.

export function validTimezone (tz) {
  try {
    Intl.DateTimeFormat('en', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

export function roleFor (email, adminEmail) {
  return adminEmail && email === adminEmail.toLowerCase() ? 'admin' : 'user'
}

export function timezoneFor (requested, fallback = 'Europe/Paris') {
  return requested && validTimezone(requested) ? requested : fallback
}
