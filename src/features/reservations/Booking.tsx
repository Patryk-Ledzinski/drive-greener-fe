import type { FormEvent } from 'react'
import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../api/client'
import { availabilityKey, availabilityQuery, chargersQuery, createReservation, reservationsQuery } from '../../api/queries'
import { DurationPicker, ErrorMessage, Message, Section } from '../../components/Controls'
import { useFormats } from '../../i18n/useFormats'
import { getOccupiedTimes, londonDate, overlaps, today, utc } from '../../utils/time'
import { SlotGrid } from './SlotGrid'
import { useNow } from './useNow'

export type BookingDraft = { date: string; hours: number; start: string | null }

export function Booking({ draft, onChange }: { draft: BookingDraft; onChange: (draft: BookingDraft) => void }) {
  const { t } = useTranslation()
  const format = useFormats()
  const now = useNow()
  const client = useQueryClient()
  const [chargerId, setChargerId] = useState<number>()
  const submitting = useRef(false)
  const chargers = useQuery(chargersQuery)
  const charger = chargers.data?.find(item => item.id === chargerId) ?? chargers.data?.[0]
  const availability = useQuery(availabilityQuery(charger?.id, draft.date))
  const reservations = useQuery(reservationsQuery)
  const mutation = useMutation({
    mutationFn: createReservation,
    onSettled: async (_, error) => {
      if (!error) {
        await Promise.all([
          client.invalidateQueries({ queryKey: availabilityKey }),
          client.invalidateQueries({ queryKey: reservationsQuery.queryKey }),
        ])
      } else if (error instanceof ApiError && error.status === 409) {
        await client.invalidateQueries({ queryKey: availabilityKey })
      }
    },
  })
  const intervals = availability.isSuccess && !availability.isFetching
    ? getOccupiedTimes(availability.data) : null
  const start = draft.start ? londonDate(draft.start) : null
  const end = start?.plus({ hours: draft.hours })
  const status = !start || !end ? null : start.toMillis() < now ? 'past' : !intervals ? 'unverified'
    : overlaps(start, end, intervals) ? 'blocked' : 'available'
  const sessionReady = reservations.data !== undefined
  const ready = Boolean(charger && sessionReady && status === 'available' && !mutation.isPending)

  function update(patch: Partial<BookingDraft>) {
    if (!mutation.isPending) mutation.reset()
    onChange({ ...draft, ...patch })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ready || !charger || !start || start.toMillis() < Date.now() || submitting.current) return
    submitting.current = true
    try {
      await mutation.mutateAsync({ chargerId: charger.id, startTime: utc(start), durationHours: draft.hours })
    } catch {
      // The mutation state provides the localized error.
    } finally {
      submitting.current = false
    }
  }

  function moveDay(days: number) {
    const date = londonDate(draft.date || today()).plus({ days }).toISODate()!
    update({ date, start: null })
  }

  return <Section id="booking-heading" title={t('booking.title')} description={t('booking.description')}>
    {chargers.isPending ? <Message>{t('booking.loadingChargers')}</Message>
      : chargers.isError ? <ErrorMessage operation="chargers" error={chargers.error} retry={() => void chargers.refetch()} />
        : !charger ? <Message>{t('booking.noChargers')}</Message>
          : <form onSubmit={submit} className="booking-form">
            <fieldset disabled={mutation.isPending} className="booking-fields">
              <div className="booking-controls">
                <label className="field">{t('booking.charger')}
                  <select value={charger.id} onChange={event => {
                    mutation.reset()
                    setChargerId(Number(event.target.value))
                  }}>
                    {chargers.data.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                </label>
                <div className="date-controls">
                  <button type="button" className="secondary" aria-label={t('booking.previous')} onClick={() => moveDay(-1)}>
                    <ArrowLeft size={17} aria-hidden="true" />
                  </button>
                  <label className="field">{t('booking.date')}
                    <input type="date" value={draft.date} onChange={event => update({ date: event.target.value, start: null })} />
                  </label>
                  <button type="button" className="secondary" aria-label={t('booking.next')} onClick={() => moveDay(1)}>
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                </div>
                <DurationPicker hours={draft.hours} onChange={hours => update({ hours })} />
              </div>
              {draft.date ? <>
                {availability.isFetching && <Message>{t('booking.loadingAvailability')}</Message>}
                {availability.isError && <ErrorMessage operation="availability" error={availability.error}
                  retry={() => void availability.refetch()} />}
                <SlotGrid date={draft.date} hours={draft.hours} now={now} selected={start} intervals={intervals}
                  onSelect={slot => update({ start: utc(slot) })} />
              </> : <Message>{t('booking.selectDate')}</Message>}
            </fieldset>
            <div className="booking-summary">
              {start && end ? <dl className="facts">
                <div><dt>{t('booking.charger')}</dt><dd>{charger.name}</dd></div>
                <div><dt>{t('common.start')}</dt><dd>{format.dateTime(start)}</dd></div>
                <div><dt>{t('common.end')}</dt><dd>{format.dateTime(end)}</dd></div>
                <div><dt>{t('common.duration')}</dt><dd>{format.hours(draft.hours)}</dd></div>
                {status && <div><dt>{t('booking.availability')}</dt><dd>{t(`booking.${status}`)}</dd></div>}
              </dl> : <p className="muted">{t('booking.selectTime')}</p>}
              <button type="submit" className="primary" disabled={!ready}>
                <Check aria-hidden="true" size={18} />
                {t(mutation.isPending ? 'booking.submitting' : 'booking.submit')}
              </button>
            </div>
            {!sessionReady && <Message>{t(reservations.isError ? 'booking.sessionUnavailable' : 'booking.sessionPending')}</Message>}
            {mutation.isSuccess && <Message>{t('booking.success')}</Message>}
            {mutation.isError && <ErrorMessage operation="create" error={mutation.error} />}
          </form>}
  </Section>
}
