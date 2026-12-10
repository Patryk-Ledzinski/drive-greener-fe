import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { DailyMix } from '../api/queries'
import { forecasts, mockApi, renderApp, reservation } from './fixtures'

it('shows all days, ties and completeness, and distinguishes zero from missing data', async () => {
  const mix: DailyMix[] = [
    { ...forecasts[0], energyMix: { gas: 100 }, cleanEnergyPercentage: 0 },
    { ...forecasts[1], energyMix: { gas: 100 }, cleanEnergyPercentage: 0 },
    { ...forecasts[2], energyMix: {}, cleanEnergyPercentage: null, complete: false, availableIntervals: 0 },
  ]
  mockApi({ mix })
  await renderApp()
  const cards = await screen.findAllByRole('article')
  expect(cards).toHaveLength(3)
  expect(screen.getAllByText('Cleanest day')).toHaveLength(2)
  expect(within(cards[0]).getByText('0%')).toBeVisible()
  expect(within(cards[1]).getByText(/30 of 48 intervals/)).toBeVisible()
  expect(within(cards[2]).getByText('No forecast data available.')).toBeVisible()
  expect(within(cards[2]).queryByText('0%')).toBeNull()
})

it('loads a different duration and handles missing complete windows', async () => {
  const fetch = mockApi({ overrides: path => path.endsWith('hours=4')
    ? Response.json({ durationHours: 4, cleanEnergyPercentage: null, windows: [] }) : undefined })
  const { user } = await renderApp()
  const best = within(screen.getByRole('region', { name: 'Best charging window' }))
  expect(await best.findByRole('button', { name: 'Book this window' })).toBeEnabled()
  await user.click(best.getByRole('radio', { name: '4 h' }))
  expect(await best.findByText(/forecast does not cover a full charging window/)).toBeVisible()
  expect(fetch.mock.calls.some(([path]) => path.endsWith('hours=4'))).toBe(true)
})

it('blocks past starts and whole-duration conflicts, including off-grid reservations', async () => {
  mockApi({ occupied: [{ startTime: '2026-07-12T14:15:00Z', endTime: '2026-07-12T16:15:00Z' }] })
  await renderApp()
  expect(await screen.findByRole('button', { name: '12:00 · Available' })).toBeEnabled()
  expect(screen.getByRole('button', { name: '14:00 · Full duration unavailable' })).toBeDisabled()
  expect(screen.getByRole('button', { name: '15:00 · Occupied' })).toBeDisabled()
  expect(screen.getByRole('button', { name: '09:00 · In the past' })).toBeDisabled()
})

it('keeps booking usable during an energy outage and waits for session initialization', async () => {
  let loadSession!: (response: Response) => void
  const session = new Promise<Response>(resolve => { loadSession = resolve })
  let ready = false
  const fetch = mockApi({ overrides: (path, method) => {
    if (path === '/api/energy/mix') return Response.json({ detail: 'Provider offline' }, { status: 503 })
    if (path === '/api/reservations' && method === 'POST') {
      ready = true
      return Response.json(reservation, { status: 201 })
    }
    if (path === '/api/reservations') return ready ? Response.json([reservation]) : session
  } })
  const { user } = await renderApp()
  expect(await screen.findByText('The energy data service is temporarily unavailable.')).toBeVisible()
  await user.click(await screen.findByRole('button', { name: '12:00 · Available' }))
  const confirm = screen.getByRole('button', { name: 'Confirm reservation' })
  expect(confirm).toBeDisabled()
  loadSession(Response.json([]))
  await waitFor(() => expect(confirm).toBeEnabled())
  await user.click(confirm)
  expect(await screen.findByText('Reservation confirmed.')).toBeVisible()
  expect(fetch).toHaveBeenCalledWith('/api/reservations', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ chargerId: 1, startTime: '2026-07-12T11:00:00Z', durationHours: 3 }),
  }))
})

it('localizes a conflict and refreshes the calendar without exposing backend detail', async () => {
  let conflict = false
  const fetch = mockApi({ overrides: (path, method) => {
    if (method === 'POST') {
      conflict = true
      return Response.json({ detail: 'The charger is already booked for part of this time.' }, { status: 409 })
    }
    if (conflict && path.includes('/chargers/')) {
      return Response.json([{ startTime: '2026-07-12T11:00:00Z', endTime: '2026-07-12T14:00:00Z' }])
    }
  } })
  const { user } = await renderApp()
  await user.click(await screen.findByRole('button', { name: '12:00 · Available' }))
  await user.click(screen.getByRole('button', { name: 'Polish' }))
  await user.click(screen.getByRole('button', { name: 'Potwierdź rezerwację' }))
  expect(await screen.findByText(/Ładowarka została właśnie zarezerwowana/)).toBeVisible()
  expect(screen.queryByText(/The charger is already booked/)).toBeNull()
  expect(screen.getByRole('button', { name: 'Potwierdź rezerwację' })).toBeDisabled()
  expect(fetch.mock.calls.filter(([path]) => path.includes('/chargers/'))).toHaveLength(2)
})

it('confirms cancellation and refreshes the list and calendar', async () => {
  let cancelled = false
  const fetch = mockApi({ own: [reservation], overrides: (path, method) => {
    if (path === '/api/reservations/8' && method === 'DELETE') {
      cancelled = true
      return new Response(null, { status: 204 })
    }
    if (path === '/api/reservations' && cancelled) return Response.json([])
  } })
  const { user } = await renderApp()
  await screen.findByRole('button', { name: '12:00 · Available' })
  await user.click(await screen.findByRole('button', { name: 'Cancel reservation' }))
  const dialog = within(screen.getByRole('dialog', { name: 'Cancel this reservation?' }))
  expect(dialog.getByText(/Harbour Bay/)).toBeVisible()
  await user.click(dialog.getByRole('button', { name: 'Cancel reservation' }))
  expect(await screen.findByText('Reservation cancelled.')).toBeVisible()
  expect(screen.getByText('You have no reservations yet.')).toBeVisible()
  expect(fetch.mock.calls.filter(([path]) => path.includes('/chargers/'))).toHaveLength(2)
})
