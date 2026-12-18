import { api } from '../api'
import type { EventDetail, EventStatus, EventSummary } from '../types/event'

export type MyEvent = EventSummary & { registrationsCount: number }

export function getMyEvents(token: string, status?: EventStatus) {
  const query = status ? '?status=' + status : ''
  return api<MyEvent[]>('/users/me/events' + query, {
    headers: { Authorization: 'Bearer ' + token },
  })
}

export type MyEventDetail = EventDetail & {
  registrationsCount: number
  estimatedRevenue: number
  registrants: {
    id: number
    firstName: string
    lastName: string
    registeredAt: string
  }[]
}

export function getMyEvent(token: string, id: number, signal?: AbortSignal) {
  return api<MyEventDetail>('/users/me/events/' + id, {
    headers: { Authorization: 'Bearer ' + token },
    signal,
  })
}
