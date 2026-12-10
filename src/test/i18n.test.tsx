import { screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { initializeI18n, languageKey } from '../i18n'
import en from '../i18n/locales/en.json'
import pl from '../i18n/locales/pl.json'
import { mockApi, renderApp } from './fixtures'

it('starts in English on a browser configured for Polish', async () => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('pl-PL')
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['pl-PL'])
  mockApi()
  await renderApp()
  expect(await screen.findByRole('heading', { name: 'Energy forecast' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')
  expect(document.documentElement.lang).toBe('en')
})

it('switches in place, localizes the data, and restores English', async () => {
  mockApi()
  const { user } = await renderApp()
  expect(await screen.findAllByText('87.5%')).not.toHaveLength(0)
  await user.click(screen.getByRole('button', { name: 'Polish' }))
  expect(screen.getByRole('heading', { name: 'Prognoza energetyczna' })).toBeVisible()
  expect(screen.getAllByText('87,5%').length).toBeGreaterThan(0)
  expect(screen.getAllByText('Energia wiatrowa').length).toBeGreaterThan(0)
  expect(screen.getByText('12 lipca 2026')).toBeVisible()
  expect(document.documentElement.lang).toBe('pl')
  await user.click(screen.getByRole('button', { name: 'Angielski' }))
  expect(screen.getByRole('heading', { name: 'Energy forecast' })).toBeVisible()
  expect(document.documentElement.lang).toBe('en')
  expect(localStorage.getItem(languageKey)).toBe('en')
})

it('restores a saved language on a new initialization and handles invalid preferences', async () => {
  const instance = await initializeI18n()
  await instance.changeLanguage('pl')
  expect(localStorage.getItem(languageKey)).toBe('pl')
  expect((await initializeI18n()).resolvedLanguage).toBe('pl')
  expect(document.documentElement.lang).toBe('pl')
  localStorage.setItem(languageKey, 'fr')
  expect((await initializeI18n()).resolvedLanguage).toBe('en')
  instance.removeResourceBundle('pl', 'translation')
  expect(instance.t('energy.forecast')).toBe('Energy forecast')
})

it('retains charger, date, duration, start, recommendation and loaded data when switching', async () => {
  const fetch = mockApi()
  const { user } = await renderApp()
  const booking = within(screen.getByRole('region', { name: 'Book a charger' }))
  const recommendation = within(screen.getByRole('region', { name: 'Best charging window' }))
  await user.selectOptions(await booking.findByRole('combobox', { name: 'Charger' }), '2')
  const alternatives = await recommendation.findByRole('combobox')
  const selectedWindow = (alternatives as HTMLSelectElement).options[1].value
  await user.selectOptions(alternatives, selectedWindow)
  await user.click(await recommendation.findByRole('button', { name: 'Book this window' }))
  await user.click(booking.getByRole('radio', { name: '4 h' }))
  expect(await booking.findByRole('button', { name: '23:30 · Selected start' })).toBeEnabled()
  expect(booking.getByRole('button', { name: 'Confirm reservation' })).toBeEnabled()
  const requests = fetch.mock.calls.length
  await user.click(screen.getByRole('button', { name: 'Polish' }))
  expect(booking.getByRole('combobox', { name: 'Ładowarka' })).toHaveValue('2')
  expect(booking.getByRole('option', { name: 'Harbour Bay', selected: true })).toBeVisible()
  expect(booking.getByLabelText('Data')).toHaveValue('2026-07-13')
  expect(booking.getByRole('radio', { name: '4 godz.' })).toBeChecked()
  expect(booking.getByRole('button', { name: '23:30 · Wybrany początek' })).toHaveAttribute('aria-pressed', 'true')
  expect(booking.getByRole('button', { name: 'Potwierdź rezerwację' })).toBeEnabled()
  expect(recommendation.getByRole('combobox')).toHaveValue(selectedWindow)
  expect(fetch).toHaveBeenCalledTimes(requests)
})

function flatten(catalog: object, prefix = ''): Record<string, string> {
  return Object.fromEntries(Object.entries(catalog).flatMap(([key, value]) => {
    const path = [prefix, key].filter(Boolean).join('.')
    return typeof value === 'string' ? [[path, value]] : Object.entries(flatten(value, path))
  }))
}

it('keeps both locale catalogs complete with matching interpolation variables', () => {
  const english = flatten(en)
  const polish = flatten(pl)
  expect(Object.keys(polish).sort()).toEqual(Object.keys(english).sort())
  for (const [key, value] of Object.entries(english)) {
    expect(value.trim(), key).not.toBe('')
    expect(polish[key].trim(), key).not.toBe('')
    expect(polish[key].match(/{{\w+}}/g)?.sort(), key).toEqual(value.match(/{{\w+}}/g)?.sort())
  }
})
