import { api } from '../api'
import type { EventStatus, EventSummary } from '../types/event'

export type MyEvent = EventSummary & { registrationsCount: number }

export function getMyEvents(token: string, status?: EventStatus) {
  const query = status ? '?status=' + status : ''
  return api<MyEvent[]>('/users/me/events' + query, {
    headers: { Authorization: 'Bearer ' + token },
  })
}
