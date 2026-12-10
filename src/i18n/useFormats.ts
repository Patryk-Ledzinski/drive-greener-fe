import { DateTime } from 'luxon'
import { useTranslation } from 'react-i18next'
import { getLanguage } from './index'
import { zone } from '../utils/time'

export function useFormats() {
  const { t, i18n } = useTranslation()
  const locale = getLanguage(i18n.resolvedLanguage ?? null) === 'pl' ? 'pl-PL' : 'en-GB'
  const number = new Intl.NumberFormat(locale)
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 })
  return {
    number: (value: number) => number.format(value),
    percent: (value: number) => percent.format(value / 100),
    date: (value: DateTime) => value.setZone(zone).setLocale(locale).toLocaleString(DateTime.DATE_FULL),
    dateTime: (value: DateTime) => value.setZone(zone).setLocale(locale).toLocaleString({
      ...DateTime.DATETIME_MED, hourCycle: 'h23', timeZoneName: 'short',
    }),
    time: (value: DateTime) => value.setZone(zone).setLocale(locale).toLocaleString({
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }),
    hours: (value: number) => t('common.hours', { value: number.format(value) }),
  }
}
