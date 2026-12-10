import { queryOptions } from '@tanstack/react-query'
import { dayRange } from '../utils/time'
import { request } from './client'

export type DailyMix = {
  date: string
  energyMix: Record<string, number>
  cleanEnergyPercentage: number | null
  availableIntervals: number
  expectedIntervals: number
  complete: boolean
}

export type ChargingWindow = { from: string; to: string }
type BestWindows = {
  durationHours: number
  cleanEnergyPercentage: number | null
  windows: ChargingWindow[]
}

export type Charger = { id: number; name: string }
export type Interval = { startTime: string; endTime: string }
export type Reservation = Interval & {
  id: number
  chargerId: number
  chargerName: string
  durationHours: number
}
export type ReservationInput = Pick<Reservation, 'chargerId' | 'startTime' | 'durationHours'>

export const mixQuery = queryOptions({
  queryKey: ['mix'],
  queryFn: ({ signal }) => request<DailyMix[]>('/energy/mix', { signal }),
})
export const windowsQuery = (hours: number) => queryOptions({
  queryKey: ['best-window', hours],
  queryFn: ({ signal }) => request<BestWindows>(`/energy/best-window?hours=${hours}`, { signal }),
})
export const chargersQuery = queryOptions({
  queryKey: ['chargers'],
  queryFn: ({ signal }) => request<Charger[]>('/chargers', { signal }),
})
export const reservationsQuery = queryOptions({
  queryKey: ['reservations'],
  queryFn: ({ signal }) => request<Reservation[]>('/reservations', { signal, cache: 'no-store' }),
})
export const availabilityKey = ['availability']
export const availabilityQuery = (id: number | undefined, date: string) => queryOptions({
  queryKey: [...availabilityKey, id, date],
  enabled: id !== undefined && dayRange(date) !== null,
  queryFn: ({ signal }) => {
    const range = dayRange(date)
    if (!range) throw new RangeError('Invalid day')
    const query = new URLSearchParams(range)
    return request<Interval[]>(`/chargers/${id}/reservations?${query}`, { signal, cache: 'no-store' })
  },
})

const csrfHeaders = { 'X-Drive-Greener-CSRF': '1' }

export const createReservation = (input: ReservationInput) => request<Reservation>('/reservations', {
  method: 'POST',
  headers: { ...csrfHeaders, 'Content-Type': 'application/json' },
  body: JSON.stringify(input),
})

export const cancelReservation = (id: number) => request<void>(`/reservations/${id}`, {
  method: 'DELETE',
  headers: csrfHeaders,
})
