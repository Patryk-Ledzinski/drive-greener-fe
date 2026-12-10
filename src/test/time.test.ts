import { describe, expect, it } from 'vitest'
import { dayRange, daySlots, getOccupiedTimes, londonDate, overlaps, utc } from '../utils/time'

describe('London booking time', () => {
  it('generates one slot per real half hour across both DST transitions', () => {
    expect(daySlots('2026-03-28')).toHaveLength(48)
    expect(daySlots('2026-03-29')).toHaveLength(46)
    const autumn = daySlots('2026-10-25')
    expect(autumn).toHaveLength(50)
    expect(autumn.filter(slot => slot.hour === 1 && slot.minute === 30).map(utc))
      .toEqual(['2026-10-25T00:30:00Z', '2026-10-25T01:30:00Z'])
  })

  it('extends the query range six hours beyond the next local midnight', () => {
    expect(dayRange('2026-03-29')).toEqual({
      from: '2026-03-29T00:00:00Z',
      to: '2026-03-30T05:00:00Z',
    })
    expect(dayRange('')).toBeNull()
  })

  it('calculates elapsed duration and detects partial collisions across midnight', () => {
    const start = londonDate('2026-07-12T23:30')
    const end = start.plus({ hours: 3 })
    expect(utc(end)).toBe('2026-07-13T01:30:00Z')
    const occupied = getOccupiedTimes([{ startTime: '2026-07-13T01:15+01:00', endTime: '2026-07-13T02:45+01:00' }])
    expect(overlaps(start, end, occupied)).toBe(true)
    const adjacent = londonDate('2026-07-13T02:45')
    expect(overlaps(adjacent, adjacent.plus({ hours: 1 }), occupied)).toBe(false)
  })
})
