import { http, HttpResponse } from 'msw'
import { api, ApiError } from '../api'

import {
  getRegistrations,
  saveRegistrations,
  getUpdatedEvents,
  isAlreadyRegistered,
} from './registrations'

import type { EventSummary } from '../types/event'

// Construire une réponse d'erreur au format du backend
function errorResponse(
  status: number,
  message: string | string[],
  error: string,
) {
  return HttpResponse.json(
    {
      statusCode: status,
      message,
      error,
    },
    { status },
  )
}

// Vérifier l'identité auprès du véritable backend
async function getCurrentUser(request: Request) {
  const authorization = request.headers.get('Authorization')

  if (!authorization?.startsWith('Bearer ')) {
    return null
  }

  return api<{ id: number }>('/users/me', {
    headers: {
      Authorization: authorization,
    },
  })
}

// Retourner uniquement les propriétés d'un EventSummary
function toSummary(event: EventSummary): EventSummary {
  return {
    id: event.id,
    title: event.title,
    location: event.location,
    startAt: event.startAt,
    endAt: event.endAt,
    capacity: event.capacity,
    remainingPlaces: event.remainingPlaces,
    price: event.price,
    status: event.status,
  }
}

export const registrationHandlers = [

  // US06 : inscription à un événement
  http.post(
    '/api/events/:id/registrations',
    async ({ params, request }) => {
      try {
        const user = await getCurrentUser(request)

        if (!user) {
          return errorResponse(
            401,
            'Missing token',
            'Unauthorized',
          )
        }

        if (!/^\d+$/.test(String(params.id))) {
          return errorResponse(
            400,
            'Validation failed (numeric string is expected)',
            'Bad Request',
          )
        }

        const eventId = Number(params.id)

        const event = getUpdatedEvents().find(
          event => event.id === eventId,
        )

        // Événement inexistant ou non validé
        if (!event || event.status !== 'APPROVED') {
          return errorResponse(
            404,
            'Event not found',
            'Not Found',
          )
        }

        // Événement déjà commencé
        if (Date.parse(event.startAt) <= Date.now()) {
          return errorResponse(
            409,
            'Event has already started',
            'Conflict',
          )
        }

        // Utilisateur déjà inscrit
        if (isAlreadyRegistered(user.id, eventId)) {
          return errorResponse(
            409,
            'Already registered',
            'Conflict',
          )
        }

        // Événement complet
        if (event.remainingPlaces <= 0) {
          return errorResponse(
            409,
            'Event is full',
            'Conflict',
          )
        }

        const registrations = getRegistrations()

        // Création de l'inscription
        const registration = {
          id: Math.max(
            0,
            ...registrations.map(r => r.id),
          ) + 1,
          userId: user.id,
          eventId,
          registeredAt: new Date().toISOString(),
        }

        registrations.push(registration)

        saveRegistrations(registrations)

        // Réponse HTTP 201
        return HttpResponse.json(
          {
            id: registration.id,
            registeredAt: registration.registeredAt,
            event: toSummary({
              ...event,
              remainingPlaces: event.remainingPlaces - 1,
            }),
          },
          { status: 201 },
        )
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return errorResponse(
            401,
            'Invalid or expired token',
            'Unauthorized',
          )
        }

        return errorResponse(
          503,
          'Service unavailable',
          'Service Unavailable',
        )
      }
    },
  ),

  // US08 : récupérer mes inscriptions
  http.get(
    '/api/users/me/registrations',
    async ({ request }) => {
      try {
        const user = await getCurrentUser(request)

        if (!user) {
          return errorResponse(
            401,
            'Missing token',
            'Unauthorized',
          )
        }

        const url = new URL(request.url)

        const when =
          url.searchParams.get('when') ?? 'upcoming'

        if (when !== 'upcoming' && when !== 'past') {
          return errorResponse(
            400,
            ['when must be upcoming or past'],
            'Bad Request',
          )
        }

        const events = getUpdatedEvents()
        const now = Date.now()

        const results = getRegistrations()
          .filter(registration =>
            registration.userId === user.id,
          )
          .flatMap(registration => {
            const event = events.find(
              event => event.id === registration.eventId,
            )

            if (!event) return []

            const start = Date.parse(event.startAt)

            if (when === 'upcoming' && start < now) {
              return []
            }

            if (when === 'past' && start >= now) {
              return []
            }

            return [{
              id: registration.id,
              registeredAt: registration.registeredAt,
              event: toSummary(event),
            }]
          })
          .sort((a, b) => {
            const difference =
              Date.parse(a.event.startAt) -
              Date.parse(b.event.startAt)

            return when === 'past'
              ? -difference
              : difference
          })

        return HttpResponse.json(results, {
          status: 200,
        })
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return errorResponse(
            401,
            'Invalid or expired token',
            'Unauthorized',
          )
        }

        return errorResponse(
          503,
          'Service unavailable',
          'Service Unavailable',
        )
      }
    },
  ),
]