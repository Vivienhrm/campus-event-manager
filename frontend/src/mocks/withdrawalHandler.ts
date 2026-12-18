import { http, HttpResponse } from 'msw'
import { api, ApiError } from '../api'
import { getRegistrations, getUpdatedEvents, saveRegistrations } from './registrations'

function failure(status: number, message: string, error: string) {
  return HttpResponse.json({ statusCode: status, message, error }, { status })
}

export const withdrawalHandler = http.delete(
  '/api/events/:id/registrations/me',
  async ({ request, params }) => {
    const authorization = request.headers.get('Authorization')
    if (!authorization || !/^Bearer \S+$/.test(authorization)) {
      return failure(401, 'Missing token', 'Unauthorized')
    }
    try {
      const user = await api<{ id: number }>('/users/me', {
        headers: { Authorization: authorization },
      })
      if (!/^\d+$/.test(String(params.id))) {
        return failure(400, 'Validation failed (numeric string is expected)', 'Bad Request')
      }
      const eventId = Number(params.id)
      const event = getUpdatedEvents().find(item => item.id === eventId)
      const rows = getRegistrations()
      const index = rows.findIndex(row => row.eventId === eventId && row.userId === user.id)
      if (!event || index === -1) {
        return failure(404, 'Registration not found', 'Not Found')
      }
      if (Date.parse(event.startAt) <= Date.now()) {
        return failure(409, 'Event has already started', 'Conflict')
      }
      rows.splice(index, 1)
      saveRegistrations(rows)
      return new HttpResponse(null, { status: 204 })
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return failure(401, 'Invalid or expired token', 'Unauthorized')
      }
      return failure(503, 'Service unavailable', 'Service Unavailable')
    }
  },
)
