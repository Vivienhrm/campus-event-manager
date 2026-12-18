import { api } from '../api'
import type { EventSummary, EventDetail, EventFilters } from '../types/event'

export function getEvents(filters: EventFilters = {}): Promise<EventSummary[]> {
  const params = new URLSearchParams()
  if (filters.when) params.set('when', filters.when)
  if (filters.q) params.set('q', filters.q)
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  const query = params.toString()
  return api<EventSummary[]>('/events' + (query ? '?' + query : ''))
}

export function getEventById(id: number): Promise<EventDetail> {
  return api<EventDetail>('/events/' + id)
}
