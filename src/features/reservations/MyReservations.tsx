import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { availabilityKey, cancelReservation, reservationsQuery, type Reservation } from '../../api/queries'
import { ErrorMessage, Message, Section } from '../../components/Controls'
import { useFormats } from '../../i18n/useFormats'
import { londonDate } from '../../utils/time'
import { useNow } from './useNow'

export function MyReservations() {
  const { t } = useTranslation()
  const format = useFormats()
  const now = useNow()
  const client = useQueryClient()
  const query = useQuery(reservationsQuery)
  const [target, setTarget] = useState<Reservation | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const keep = useRef<HTMLButtonElement>(null)
  const mutation = useMutation({
    mutationFn: cancelReservation,
    onSuccess: async () => {
      dialog.current?.close()
      setTarget(null)
      await Promise.all([
        client.invalidateQueries({ queryKey: reservationsQuery.queryKey }),
        client.invalidateQueries({ queryKey: availabilityKey }),
      ])
    },
  })

  useEffect(() => {
    if (target) {
      dialog.current?.showModal()
      keep.current?.focus()
    }
  }, [target])

  return <Section id="reservations" title={t('reservations.title')} description={t('reservations.description')}>
    {query.isPending ? <Message>{t('reservations.loading')}</Message>
      : query.isError ? <ErrorMessage operation="reservations" error={query.error} retry={() => void query.refetch()} />
        : query.data.length === 0 ? <Message>{t('reservations.empty')}</Message>
          : <ul className="reservation-list">
            {query.data.map(reservation => {
              const start = londonDate(reservation.startTime)
              const end = londonDate(reservation.endTime)
              const status = now < start.toMillis() ? 'upcoming' : now < end.toMillis() ? 'active' : 'completed'
              return <li key={reservation.id}>
                <CalendarDays className="accent" size={23} aria-hidden="true" />
                <div>
                  <h3>{reservation.chargerName} <span className="badge">{t(`reservations.${status}`)}</span></h3>
                  <p>{format.dateTime(start)} → {format.dateTime(end)} · {format.hours(reservation.durationHours)}</p>
                </div>
                <button className="secondary" type="button" disabled={mutation.isPending} onClick={() => {
                  mutation.reset()
                  setTarget(reservation)
                }}>{t('reservations.cancel')}</button>
              </li>
            })}
          </ul>}
    {mutation.isSuccess && <Message>{t('reservations.cancelled')}</Message>}
    {target && <dialog ref={dialog} aria-labelledby="cancel-title" aria-describedby="cancel-description"
      onCancel={event => {
        if (mutation.isPending) event.preventDefault()
      }}
      onClose={() => setTarget(null)}>
      <h3 id="cancel-title">{t('reservations.dialogTitle')}</h3>
      <p id="cancel-description">{t('reservations.dialogDescription', {
        charger: target.chargerName, start: format.dateTime(londonDate(target.startTime)),
      })}</p>
      {mutation.isError && <ErrorMessage operation="cancel" error={mutation.error} />}
      <div className="dialog-actions">
        <button ref={keep} className="secondary" type="button" disabled={mutation.isPending}
          onClick={() => dialog.current?.close()}>{t('reservations.keep')}</button>
        <button className="danger" type="button" disabled={mutation.isPending}
          onClick={() => mutation.mutate(target.id)}>{t(mutation.isPending ? 'reservations.cancelling' : 'reservations.cancel')}</button>
      </div>
    </dialog>}
  </Section>
}
