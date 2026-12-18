import { http, HttpResponse } from 'msw'
import { getUpdatedEvents } from './registrations'
import type { EventSummary } from '../types/event'

export const handlers = [

  // US01 et US05 : liste et recherche des événements
  http.get('/api/events', ({ request }) => {
    const url = new URL(request.url)

    const when = url.searchParams.get('when') ?? 'upcoming'
    const q = url.searchParams.get('q')?.trim().toLowerCase() ?? ''
    const from = url.searchParams.get('from')
    const to = url.searchParams.get('to')

    // Vérification des paramètres autorisés
    const allowedParams = ['when', 'q', 'from', 'to']

    for (const key of url.searchParams.keys()) {
      if (!allowedParams.includes(key)) {
        return HttpResponse.json(
          {
            statusCode: 400,
            message: [`property \${key} should not exist`],
            error: 'Bad Request',
          },
          { status: 400 },
        )
      }
    }

    // Vérification de la période
    if (when !== 'upcoming' && when !== 'past') {
      return HttpResponse.json(
        {
          statusCode: 400,
          message: ['when must be upcoming or past'],
          error: 'Bad Request',
        },
        { status: 400 },
      )
    }

    // Vérification des dates
    if (
      (from !== null && Number.isNaN(Date.parse(from))) ||
      (to !== null && Number.isNaN(Date.parse(to)))
    ) {
      return HttpResponse.json(
        {
          statusCode: 400,
          message: ['Invalid date'],
          error: 'Bad Request',
        },
        { status: 400 },
      )
    }

    const now = Date.now()

    const results = getUpdatedEvents()
      .filter(event => {
        const start = Date.parse(event.startAt)

        // Seuls les événements validés sont publics
        if (event.status !== 'APPROVED') return false

        // Événements futurs ou passés
        if (when === 'upcoming' && start < now) return false
        if (when === 'past' && start >= now) return false

        // Recherche par titre et description
        if (
          q &&
          !event.title.toLowerCase().includes(q) &&
          !event.description.toLowerCase().includes(q)
        ) {
          return false
        }

        // Filtrage par dates
        if (from && start < Date.parse(from)) return false
        if (to && start >= Date.parse(to)) return false

        return true
      })
      .sort((a, b) => {
        const difference = Date.parse(a.startAt) - Date.parse(b.startAt)

        return when === 'past' ? -difference : difference
      })

    // Retourner uniquement les informations de la liste
    const summaries: EventSummary[] = results.map(event => ({
      id: event.id,
      title: event.title,
      location: event.location,
      startAt: event.startAt,
      endAt: event.endAt,
      capacity: event.capacity,
      remainingPlaces: event.remainingPlaces,
      price: event.price,
      status: event.status,
    }))

    return HttpResponse.json(summaries, { status: 200 })
  }),

  // US02 : détail d'un événement
  http.get('/api/events/:id', ({ params }) => {
    const id = Number(params.id)

    if (!/^\d+$/.test(String(params.id))) {
      return HttpResponse.json(
        {
          statusCode: 400,
          message: 'Validation failed (numeric string is expected)',
          error: 'Bad Request',
        },
        { status: 400 },
      )
    }

    const event = getUpdatedEvents().find(
      event => event.id === id && event.status === 'APPROVED',
    )

    if (!event) {
      return HttpResponse.json(
        {
          statusCode: 404,
          message: 'Event not found',
          error: 'Not Found',
        },
        { status: 404 },
      )
    }

    return HttpResponse.json(event, { status: 200 })
  }),
]