import { createContext, useContext, useEffect, useState } from 'react'
import en from './locales/en.json'
import mr from './locales/mr.json'
import hi from './locales/hi.json'

const dictionaries = { en, mr, hi }
const storageKey = 'legalease_language'
const LocaleContext = createContext(null)
function initialLanguage() {
  try { const saved = localStorage.getItem(storageKey); return Object.hasOwn(dictionaries, saved) ? saved : 'en' } catch { return 'en' }
}
export function LocaleProvider({ children }) {
  const [language, setLanguage] = useState(initialLanguage)
  function changeLanguage(next) {
    if (Object.hasOwn(dictionaries, next)) setLanguage(next)
  }
  function t(key, values = {}) {
    if (typeof key !== 'string') return key
    // Localize known server-generated status messages without changing stored data.
    const patterns = [
      [/^Contract (.+) updated$/, 'Contract {{id}} updated', 'id'],
      [/^Client added: (.+)$/, 'Client added: {{name}}', 'name'],
      [/^(?:Team|Tea) added: (.+)$/, 'Team added: {{name}}', 'name'],
      [/^File exceeds the (\d+) MB upload limit\.$/, 'File exceeds the {{size}} MB upload limit.', 'size'],
    ]
    if (language !== 'en') for (const [pattern, message, field] of patterns) {
      const match = key.match(pattern)
      if (match && key !== message) return t(message, { [field]: match[1] })
    }
    const template = Object.hasOwn(dictionaries[language], key) ? dictionaries[language][key] : key
    return template.replace(/\{\{(\w+)\}\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name] ?? '') : match)
  }
  useEffect(() => {
    document.documentElement.lang = language
    document.title = dictionaries[language]['LegalEase — Contract Risk Analyzer']
    try { localStorage.setItem(storageKey, language) } catch { /* still works in this session */ }
  }, [language])
  return <LocaleContext.Provider value={{ language, changeLanguage, t }}>{children}</LocaleContext.Provider>
}
export function useLocale() { return useContext(LocaleContext) }
