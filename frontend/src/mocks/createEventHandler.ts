import { http, HttpResponse } from 'msw'
import { api, ApiError } from '../api'
import { validateEvent, type NewEvent } from '../services/createEvent'
import type { EventDetail } from '../types/event'

export const createdEventsKey = 'campus.mockCreatedEvents.v1'

function fail(status: number, message: string, error: string) {
  return HttpResponse.json({ statusCode: status, message: status === 400 ? [message] : message, error }, { status })
}

export const createEventHandler = http.post('/api/events', async ({ request }) => {
  const authorization = request.headers.get('Authorization')
  if (!authorization || !/^Bearer \S+$/.test(authorization)) return fail(401, 'Missing token', 'Unauthorized')
  try {
    const user = await api<EventDetail['organizer'] & { role: string }>('/users/me', {
      headers: { Authorization: authorization },
    })
    if (!['ORGANIZER', 'ADMIN', 'SUPERADMIN'].includes(user.role))
      return fail(403, 'Insufficient role', 'Forbidden')
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') return fail(400, 'Corps invalide', 'Bad Request')
    const fields = ['title', 'description', 'location', 'capacity', 'price', 'startAt', 'endAt']
    const extra = Object.keys(body).find(key => !fields.includes(key))
    if (extra) return fail(400, 'property ' + extra + ' should not exist', 'Bad Request')
    const input = body as NewEvent
    const problem = validateEvent(input)
    if (problem) return fail(400, problem, 'Bad Request')
    const rows: EventDetail[] = JSON.parse(localStorage.getItem(createdEventsKey) ?? '[]')
    const now = new Date().toISOString()
    const { id, firstName, lastName } = user
    const event: EventDetail = {
      ...input, price: input.price ?? null, id: Math.max(1000, ...rows.map(row => row.id)) + 1,
      startAt: new Date(input.startAt).toISOString(), endAt: new Date(input.endAt).toISOString(),
      organizer: { id, firstName, lastName }, remainingPlaces: input.capacity,
      status: 'PENDING', createdAt: now, updatedAt: now,
    }
    localStorage.setItem(createdEventsKey, JSON.stringify([...rows, event]))
    return HttpResponse.json(event, { status: 201 })
  } catch (error) {
    if (error instanceof ApiError && error.status === 401)
      return fail(401, 'Invalid or expired token', 'Unauthorized')
    return fail(503, 'Service unavailable', 'Service Unavailable')
  }
})
