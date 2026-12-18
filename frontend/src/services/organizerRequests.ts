import { api, postJson } from '../api'
import type { OrganizerRequest } from '../types/organizerRequest'

export function getMyRequests(token: string) {
  return api<OrganizerRequest[]>('/organizer-requests/me', {
    headers: { Authorization: `Bearer ${token}` },
  })
}

export function submitRequest(token: string, motivation: string) {
  return api<OrganizerRequest>('/organizer-requests', {
    ...postJson({ motivation }),
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  })
}
