import { api } from '../api'

export function withdrawFromEvent(eventId: number, token: string) {
  return api<void>(`/events/${eventId}/registrations/me`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
}
