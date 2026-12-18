import type { EventSummary } from './event'

export interface Registration {
  id: number
  registeredAt: string
  event: EventSummary
}