import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Header } from './components/Header'
import { BestWindow } from './features/energy/BestWindow'
import { EnergyForecast } from './features/energy/EnergyForecast'
import { Booking, type BookingDraft } from './features/reservations/Booking'
import { MyReservations } from './features/reservations/MyReservations'
import { londonDate, today } from './utils/time'

export function App() {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<BookingDraft>(() => ({ date: today(), hours: 3, start: null }))
  const booking = useRef<HTMLDivElement>(null)
  return <>
    <Header />
    <main className="layout">
      <EnergyForecast />
      <BestWindow onBook={(window, hours) => {
        setDraft({ date: londonDate(window.from).toISODate()!, start: window.from, hours })
        booking.current?.scrollIntoView({ block: 'start' })
        booking.current?.focus({ preventScroll: true })
      }} />
      <div ref={booking} tabIndex={-1} aria-labelledby="booking-heading"><Booking draft={draft} onChange={setDraft} /></div>
      <MyReservations />
    </main>
    <footer><span>{t('app.timeZone')}</span><span>{t('app.source')}</span></footer>
  </>
}
