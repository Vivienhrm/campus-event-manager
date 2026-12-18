import { api } from '../api'
import type { OrganizerRequest } from '../types/organizerRequest'

export type RequestStatus = OrganizerRequest['status']
export type AdminRequest = OrganizerRequest & {
  user: { id: number; email: string; firstName: string; lastName: string; role: string }
}

export function getRequests(token: string, status: RequestStatus, signal: AbortSignal) {
  return api<AdminRequest[]>('/admin/organizer-requests?status=' + status, {
    headers: { Authorization: 'Bearer ' + token },
    signal,
  })
}

export type RequestDecision = Exclude<RequestStatus, 'PENDING'>

export function decideRequest(token: string, id: number, decision: RequestDecision) {
  return api<AdminRequest>(`/admin/organizer-requests/${id}`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ decision }),
  })
}
