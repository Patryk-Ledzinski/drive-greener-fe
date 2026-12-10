import { DateTime } from 'luxon'
import type { Interval } from '../api/queries'

export const zone = 'Europe/London'
export const londonDate = (date: string) => DateTime.fromISO(date, { zone })
export const today = () => DateTime.now().setZone(zone).toISODate()!
export const utc = (date: DateTime) => date.toUTC().toISO({ suppressMilliseconds: true })!

export function dayRange(date: string) {
  const start = londonDate(date).startOf('day')
  return start.isValid ? {
    from: utc(start),
    to: utc(start.plus({ days: 1 }).plus({ hours: 6 })),
  } : null
}

export function daySlots(date: string) {
  const start = londonDate(date).startOf('day')
  const end = start.plus({ days: 1 })
  const slots: DateTime[] = []
  for (let slot = start; slot < end; slot = slot.plus({ minutes: 30 })) {
    slots.push(slot)
  }
  return slots
}

export function getOccupiedTimes(intervals: Interval[]) {
  return intervals.map(({ startTime, endTime }) => ({
    start: londonDate(startTime).toMillis(),
    end: londonDate(endTime).toMillis(),
  }))
}

export function overlaps(start: DateTime, end: DateTime, intervals: ReturnType<typeof getOccupiedTimes>) {
  return intervals.some(interval => start.toMillis() < interval.end && end.toMillis() > interval.start)
}
