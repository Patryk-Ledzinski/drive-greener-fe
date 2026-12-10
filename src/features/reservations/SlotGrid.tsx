import { Ban, Clock3, CircleHelp, Dot, LockKeyhole, Minus, Play } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { DateTime } from 'luxon'
import { useFormats } from '../../i18n/useFormats'
import { daySlots, getOccupiedTimes, londonDate, overlaps, utc } from '../../utils/time'

const icons = {
  available: Dot, occupied: LockKeyhole, past: Clock3, blocked: Ban,
  unverified: CircleHelp, selected: Play, selectedRange: Minus,
}

export function SlotGrid({ date, hours, now, selected, intervals, onSelect }: {
  date: string; hours: number; now: number; selected: DateTime | null
  intervals: ReturnType<typeof getOccupiedTimes> | null; onSelect: (date: DateTime) => void
}) {
  const { t } = useTranslation()
  const format = useFormats()
  const slots = daySlots(date)
  const selectedEnd = selected?.plus({ hours })
  const times = slots.map(format.time)
  return <>
    <h3 id="slots">{t('booking.slots', { date: format.date(londonDate(date)) })}</h3>
    <div className="slot-grid" role="group" aria-labelledby="slots">
      {slots.map((slot, index) => {
        const past = slot.toMillis() < now
        const occupied = intervals && overlaps(slot, slot.plus({ minutes: 30 }), intervals)
        const blocked = intervals && overlaps(slot, slot.plus({ hours }), intervals)
        const picked = slot.toMillis() === selected?.toMillis()
        const inRange = selected && selectedEnd && slot > selected && slot < selectedEnd
        const availability = past ? 'past' : !intervals ? 'unverified' : occupied ? 'occupied'
          : blocked ? 'blocked' : 'available'
        const state = picked ? 'selected' : inRange ? 'selectedRange' : availability
        const time = times.indexOf(times[index]) !== times.lastIndexOf(times[index])
          ? `${times[index]} ${slot.setLocale('en-GB').offsetNameShort}` : times[index]
        const Icon = icons[state]
        const statuses = state !== availability && availability !== 'available'
          ? `${t(`booking.${state}`)} · ${t(`booking.${availability}`)}` : t(`booking.${state}`)
        return <button type="button" className={`slot ${state}`} key={utc(slot)}
          disabled={availability !== 'available'} aria-pressed={picked}
          aria-label={t('booking.slotLabel', { time, status: statuses })}
          onClick={() => onSelect(slot)}>
          {time}<Icon aria-hidden="true" size={13} />
        </button>
      })}
    </div>
    <ul className="slot-legend" aria-label={t('booking.legend')}>
      {Object.entries(icons).map(([state, Icon]) => <li key={state}>
        <span className={`slot-icon ${state}`}>
          <Icon aria-hidden="true" size={13} />
        </span>
        {t(`booking.${state}`)}
      </li>)}
    </ul>
  </>
}
