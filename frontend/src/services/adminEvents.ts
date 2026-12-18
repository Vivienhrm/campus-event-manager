import { api } from '../api'
import type { EventDetail, EventSummary, EventStatus } from '../types/event'

export type AdminEvent = EventSummary & Pick<EventDetail, 'organizer' | 'createdAt'>

export function getAdminEvents(token: string, status: EventStatus, signal: AbortSignal) {
  return api<AdminEvent[]>('/admin/events?status=' + status, {
    headers: { Authorization: 'Bearer ' + token },
    signal,
  })
}

export type Decision = 'APPROVED' | 'REJECTED'

export function reviewEvent(token: string, id: number, status: Decision) {
  return api<EventDetail>(`/admin/events/${id}/status`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
}
