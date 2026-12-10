import { expect, it, vi } from 'vitest'
import { request } from '../api/client'
import { cancelReservation, createReservation } from '../api/queries'

it('includes the session cookie and uses the required mutation headers', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ id: 8 })).mockResolvedValueOnce(new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  const input = { chargerId: 2, startTime: '2026-12-11T12:30:00Z', durationHours: 4 }
  await expect(createReservation(input)).resolves.toEqual({ id: 8 })
  await expect(cancelReservation(8)).resolves.toBeUndefined()
  expect(fetch).toHaveBeenNthCalledWith(1, '/api/reservations', {
    credentials: 'include', method: 'POST', body: JSON.stringify(input),
    headers: { 'X-Drive-Greener-CSRF': '1', 'Content-Type': 'application/json' },
  })
  expect(fetch).toHaveBeenNthCalledWith(2, '/api/reservations/8', {
    credentials: 'include', method: 'DELETE', headers: { 'X-Drive-Greener-CSRF': '1' },
  })
})

it('preserves problem details and handles network, HTML and empty responses', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json({ detail: 'Taken' }, { status: 409, headers: { 'Content-Type': 'application/problem+json' } }))
    .mockRejectedValueOnce(new TypeError())
    .mockResolvedValueOnce(new Response('<html/>', { status: 503 }))
    .mockResolvedValueOnce(new Response(null))
    .mockResolvedValueOnce(new Response('<html/>')))
  await expect(request('/reservations')).rejects.toMatchObject({ status: 409, detail: 'Taken' })
  await expect(request('/reservations')).rejects.toMatchObject({ status: null })
  await expect(request('/reservations')).rejects.toMatchObject({ status: 503 })
  await expect(request('/reservations')).rejects.toMatchObject({ status: 200 })
  await expect(request('/reservations')).rejects.toMatchObject({ status: 200 })
})
