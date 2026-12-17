export type EventStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'

export interface EventSummary {
  id: number
  title: string
  location: string
  startAt: string
  endAt: string
  capacity: number
  remainingPlaces: number
  price: number | null
  status: EventStatus
}

export interface EventDetail extends EventSummary {
  description: string
  organizer: {
    id: number
    firstName: string
    lastName: string
  }
  createdAt: string
  updatedAt: string
}

export interface EventFilters {
  when?: 'upcoming' | 'past'
  q?: string
  from?: string
  to?: string
}