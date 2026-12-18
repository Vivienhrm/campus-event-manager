import { http, HttpResponse } from 'msw'
import { api, ApiError } from '../api'
import type { OrganizerRequest } from '../types/organizerRequest'

const key = 'campus.mockOrganizerRequests.v1'
type Row = OrganizerRequest & { userId: number }

function fail(status: number, message: string | string[], error: string) {
  return HttpResponse.json({ statusCode: status, message, error }, { status })
}

async function respond(request: Request) {
  const authorization = request.headers.get('Authorization')
  if (!authorization || !/^Bearer \S+$/.test(authorization)) {
    return fail(401, 'Missing token', 'Unauthorized')
  }
  try {
    const user = await api<{ id: number; role: string }>('/users/me', {
      headers: { Authorization: authorization },
    })
    const post = request.method === 'POST'
    const body = post ? await request.json().catch(() => null) : null
    const rows: Row[] = JSON.parse(localStorage.getItem(key) ?? '[]')
    const mine = rows.filter(row => row.userId === user.id)
    if (!post) {
      return HttpResponse.json(mine.sort((a,b) => b.createdAt.localeCompare(a.createdAt))
        .map(({ id, motivation, status, createdAt, reviewedAt }) =>
          ({ id, motivation, status, createdAt, reviewedAt })))
    }
    if (user.role !== 'MEMBER') return fail(403, 'Already an organizer', 'Forbidden')
    if (!body || typeof body !== 'object' || !('motivation' in body) ||
        Object.keys(body).length !== 1 || typeof body.motivation !== 'string' ||
        Array.from(body.motivation.trim()).length < 20 ||
        Array.from(body.motivation).length > 1000) {
      return fail(400, ['La motivation doit contenir entre 20 et 1 000 caractères.'], 'Bad Request')
    }
    if (mine.some(row => row.status === 'PENDING')) {
      return fail(409, 'A request is already pending', 'Conflict')
    }
    const created: OrganizerRequest = {
      id: Math.max(0, ...rows.map(row => row.id)) + 1,
      motivation: body.motivation.trim(),
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      reviewedAt: null,
    }
    rows.push({ ...created, userId: user.id })
    localStorage.setItem(key, JSON.stringify(rows))
    return HttpResponse.json(created, { status: 201 })
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return fail(401, 'Invalid or expired token', 'Unauthorized')
    }
    return fail(503, 'Service unavailable', 'Service Unavailable')
  }
}

export const organizerHandlers = [
  http.get('/api/organizer-requests/me', ({ request }) => respond(request)),
  http.post('/api/organizer-requests', ({ request }) => respond(request)),
]
