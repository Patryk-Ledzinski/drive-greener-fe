import { lazy, Suspense } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Leaf } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { type DailyMix, mixQuery } from '../../api/queries'
import { ErrorMessage, Message, Section } from '../../components/Controls'
import { useFormats } from '../../i18n/useFormats'
import { londonDate } from '../../utils/time'

const EnergyChart = lazy(() => import('./EnergyChart'))

const sourceColors = {
  wind: '#17a36c', nuclear: '#6f62ce', solar: '#eea629', biomass: '#7fa537', hydro: '#1e9abf',
  gas: '#688796', coal: '#785d59', imports: '#cc7097', other: '#a29bb4',
}
const sourceColor = (source: string) => sourceColors[source as keyof typeof sourceColors] ?? sourceColors.other

function ForecastCard({ day, heading, cleanest }: { day: DailyMix; heading: string; cleanest: boolean }) {
  const { t } = useTranslation()
  const format = useFormats()
  const mix = Object.entries(day.energyMix).map(([source, value]) => ({
    name: t(`sources.${source}`, { defaultValue: t('sources.other') }), value, fill: sourceColor(source), source,
  }))
  return <article className="forecast-card">
    <div className="forecast-heading">
      <div><h3>{heading}</h3><time dateTime={day.date}>{format.date(londonDate(day.date))}</time></div>
      {cleanest && <span className="badge"><Leaf aria-hidden="true" size={13} />{t('energy.cleanest')}</span>}
    </div>
    {day.cleanEnergyPercentage === null ? <Message>{t('energy.noData')}</Message> : <>
      <div className="chart">
        <Suspense fallback={<span className="sr-only" role="status">{t('energy.chartLoading')}</span>}>
          <EnergyChart data={mix} label={t('energy.legend')} formatPercent={format.percent} />
        </Suspense>
        <div className="chart-center">
          <strong>{format.percent(day.cleanEnergyPercentage)}</strong><span>{t('energy.clean')}</span>
        </div>
      </div>
      <ul className="source-list" aria-label={t('energy.legend')}>
        {mix.map(item => <li key={item.source}>
          <span className="source-color" style={{ backgroundColor: item.fill }} aria-hidden="true" />
          <span>{item.name}</span><strong>{format.percent(item.value)}</strong>
        </li>)}
      </ul>
    </>}
    {!day.complete && <p className="note">{t('energy.incomplete', {
      available: format.number(day.availableIntervals), expected: format.number(day.expectedIntervals),
    })}</p>}
  </article>
}

export function EnergyForecast() {
  const query = useQuery(mixQuery)
  const { t } = useTranslation()
  const days = query.data ?? []
  const maximum = Math.max(...days.flatMap(day => day.cleanEnergyPercentage ?? []))
  const labels = ['energy.today', 'energy.tomorrow', 'energy.dayAfter']
  return <Section id="forecast" title={t('energy.forecast')} description={t('energy.forecastDescription')}>
    {query.isPending ? <Message>{t('energy.loading')}</Message>
      : query.isError ? <ErrorMessage operation="mix" error={query.error} retry={() => void query.refetch()} />
        : days.length === 0 ? <Message>{t('energy.noData')}</Message>
          : <>
            <div className="forecast-grid">
              {days.map((day, index) => <ForecastCard key={day.date} day={day}
                heading={index < labels.length ? t(labels[index]) : ''}
                cleanest={day.cleanEnergyPercentage === maximum} />)}
            </div>
            {Number.isFinite(maximum) && days.some(day => !day.complete) &&
              <p className="note">{t('energy.partialComparison')}</p>}
          </>}
  </Section>
}
