import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { windowsQuery, type ChargingWindow } from '../../api/queries'
import { DurationPicker, ErrorMessage, Message, Section } from '../../components/Controls'
import { useFormats } from '../../i18n/useFormats'
import { londonDate } from '../../utils/time'

export function BestWindow({ onBook }: { onBook: (window: ChargingWindow, hours: number) => void }) {
  const { t } = useTranslation()
  const format = useFormats()
  const [hours, setHours] = useState(3)
  const [selected, setSelected] = useState('')
  const query = useQuery(windowsQuery(hours))
  const data = query.data
  const windows = data?.windows
  const window = windows?.find(item => item.from === selected) ?? windows?.[0]
  return <Section id="best-window" title={t('energy.best')} description={t('energy.bestDescription')}>
    <DurationPicker hours={hours} onChange={value => { setHours(value); setSelected('') }} />
    {query.isPending ? <Message>{t('energy.windowLoading')}</Message>
      : query.isError ? <ErrorMessage operation="windows" error={query.error} retry={() => void query.refetch()} />
        : !data || !window ? <Message>{t('energy.noWindow')}</Message>
          : <div className="window-result">
            {windows && windows.length > 1 && <label className="field">{t('energy.alternatives')}
              <select value={window.from} onChange={event => setSelected(event.target.value)}>
                {windows.map(item => <option key={item.from} value={item.from}>
                  {format.dateTime(londonDate(item.from))} → {format.dateTime(londonDate(item.to))}
                </option>)}
              </select>
            </label>}
            <dl className="facts">
              <div><dt>{t('common.start')}</dt><dd>{format.dateTime(londonDate(window.from))}</dd></div>
              <div><dt>{t('common.end')}</dt><dd>{format.dateTime(londonDate(window.to))}</dd></div>
              <div><dt>{t('common.duration')}</dt><dd>{format.hours(data.durationHours)}</dd></div>
              {data.cleanEnergyPercentage !== null && <div>
                <dt>{t('energy.average')}</dt><dd className="accent">{format.percent(data.cleanEnergyPercentage)}</dd>
              </div>}
            </dl>
            <button type="button" className="primary" onClick={() => onBook(window, data.durationHours)}>
              {t('energy.book')}<ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>}
  </Section>
}
