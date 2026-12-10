import { useEffect, useState } from 'react'
import { Leaf, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { languages } from '../i18n'
import { readPreference, savePreference } from '../utils/preferences'

const key = 'drive-greener-theme'

export function Header() {
  const { t, i18n } = useTranslation()
  const [preference, setPreference] = useState(() => readPreference(key))
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const dark = preference ? preference === 'dark' : systemDark

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => setSystemDark(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])

  return <header className="header">
    <div className="header-inner">
      <div className="brand">
        <span className="brand-mark"><Leaf aria-hidden="true" size={24} /></span>
        <div><h1>Drive Greener</h1><p>{t('app.slogan')}</p></div>
      </div>
      <div className="header-controls">
        <div className="language" role="group" aria-label={t('app.language')}>
          {languages.map(language => <button key={language} type="button"
            aria-label={t(language === 'en' ? 'app.languageEn' : 'app.languagePl')}
            aria-pressed={i18n.resolvedLanguage === language}
            onClick={() => void i18n.changeLanguage(language)}>{language.toUpperCase()}</button>)}
        </div>
        <button className="theme" type="button" aria-label={t(dark ? 'app.light' : 'app.dark')} onClick={() => {
          const value = dark ? 'light' : 'dark'
          savePreference(key, value)
          setPreference(value)
        }}>{dark ? <Sun aria-hidden="true" size={19} /> : <Moon aria-hidden="true" size={19} />}</button>
      </div>
    </div>
  </header>
}
