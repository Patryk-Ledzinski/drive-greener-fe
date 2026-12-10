import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Settings } from 'luxon'
import { I18nextProvider } from 'react-i18next'
import { vi } from 'vitest'
import { App } from '../App'
import { initializeI18n } from '../i18n'
import type { DailyMix, Interval, Reservation } from '../api/queries'

export const date = '2026-07-12'
export const forecasts: DailyMix[] = [
  { date, energyMix: { wind: 87.5, gas: 12.5 }, cleanEnergyPercentage: 87.5, availableIntervals: 48, expectedIntervals: 48, complete: true },
  { date: '2026-07-13', energyMix: { wind: 87.5, gas: 12.5 }, cleanEnergyPercentage: 87.5, availableIntervals: 30, expectedIntervals: 48, complete: false },
  { date: '2026-07-14', energyMix: { wind: 0, gas: 100 }, cleanEnergyPercentage: 0, availableIntervals: 48, expectedIntervals: 48, complete: true },
]
export const windows = [
  { from: '2026-07-13T11:00:00Z', to: '2026-07-13T14:00:00Z' },
  { from: '2026-07-13T22:30:00Z', to: '2026-07-14T01:30:00Z' },
]
export const reservation: Reservation = {
  id: 8, chargerId: 2, chargerName: 'Harbour Bay', startTime: windows[0].from,
  endTime: windows[0].to, durationHours: 3,
}

export function mockApi({
  mix = forecasts, occupied = [], own = [], overrides = () => undefined,
}: {
  mix?: DailyMix[]
  occupied?: Interval[]
  own?: Reservation[]
  overrides?: (path: string, method: string) => Response | Promise<Response> | undefined
} = {}) {
  const fetch = vi.fn(async (path: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    const override = overrides(path, method)
    if (override) return override
    if (path === '/api/energy/mix') return Response.json(mix)
    if (path.startsWith('/api/energy/best-window')) {
      const durationHours = Number(new URLSearchParams(path.split('?')[1]).get('hours'))
      return Response.json({ durationHours, cleanEnergyPercentage: 87.5, windows })
    }
    if (path === '/api/chargers') return Response.json([{ id: 1, name: 'Charger One' }, { id: 2, name: 'Harbour Bay' }])
    if (/^\/api\/chargers\/\d+\/reservations\?/.test(path)) return Response.json(occupied)
    if (path === '/api/reservations' && method === 'GET') return Response.json(own)
    throw new Error(`Unexpected request: ${method} ${path}`)
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

export async function renderApp() {
  vi.spyOn(Settings, 'now').mockReturnValue(Date.parse(`${date}T08:13:00Z`))
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse(`${date}T08:13:00Z`))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: 0 } } })
  const i18n = await initializeI18n()
  return {
    ...render(<I18nextProvider i18n={i18n}><QueryClientProvider client={client}><App /></QueryClientProvider></I18nextProvider>),
    user: userEvent.setup(),
    i18n,
  }
}
