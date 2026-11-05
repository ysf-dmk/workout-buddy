import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.js'
import fr from './fr.js'

const saved = (() => { try { return localStorage.getItem('wb_lang') } catch { return null } })()
const browser = typeof navigator !== 'undefined' && navigator.language?.startsWith('fr') ? 'fr' : 'en'

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, fr: { translation: fr } },
  lng: saved || browser,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnObjects: true
})

i18n.on('languageChanged', (lng) => {
  try { localStorage.setItem('wb_lang', lng) } catch {}
  document.documentElement.lang = lng
})
document.documentElement.lang = i18n.language

export default i18n
