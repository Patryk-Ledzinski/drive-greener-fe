import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'
import { readPreference, savePreference } from '../utils/preferences'
import en from './locales/en.json'
import pl from './locales/pl.json'

export const languageKey = 'drive-greener-language'
export const languages = ['en', 'pl'] as const
export const getLanguage = (value: string | null) => value === 'pl' ? 'pl' : 'en'

export async function initializeI18n() {
  const instance = createInstance()
  await instance.use(initReactI18next).init({
    resources: { en: { translation: en }, pl: { translation: pl } },
    supportedLngs: languages,
    lng: getLanguage(readPreference(languageKey)),
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  })
  document.documentElement.lang = getLanguage(instance.resolvedLanguage ?? null)
  instance.on('languageChanged', (value) => {
    const language = getLanguage(value)
    savePreference(languageKey, language)
    document.documentElement.lang = language
  })
  return instance
}
