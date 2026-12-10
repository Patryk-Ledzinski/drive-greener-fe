import { ApiError } from '../api/client'

const statusKeys = {
  mix: { 503: 'errors.energyUnavailable' },
  windows: { 400: 'errors.invalidDuration', 503: 'errors.energyUnavailable' },
  chargers: {},
  availability: { 400: 'errors.invalidRange', 404: 'errors.chargerMissing' },
  reservations: {},
  create: {
    400: 'errors.invalidBooking',
    403: 'errors.bookingForbidden',
    404: 'errors.chargerMissing',
    409: 'errors.bookingConflict',
    415: 'errors.bookingFormat',
  },
  cancel: {
    400: 'errors.invalidReservation',
    403: 'errors.cancelForbidden',
    404: 'errors.reservationMissing',
  },
} satisfies Record<string, Partial<Record<number, string>>>

export type Operation = keyof typeof statusKeys

export function errorKey(operation: Operation, error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === null) return 'errors.network'
    const keys: Partial<Record<number, string>> = statusKeys[operation]
    const key = keys[error.status]
    if (key) return key
  }
  return `errors.${operation}`
}
