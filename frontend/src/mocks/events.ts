import type { EventDetail } from '../types/event'

const now = Date.now()
const day = 24 * 60 * 60 * 1000
const hour = 60 * 60 * 1000

export const mockEvents: EventDetail[] = [
  {
    id: 1,
    title: 'Conférence DevOps en entreprise',
    location: 'Campus UPPA Anglet, amphithéâtre',
    startAt: new Date(now + 3 * day).toISOString(),
    endAt: new Date(now + 3 * day + 2 * hour).toISOString(),
    capacity: 50,
    remainingPlaces: 12,
    price: null,
    status: 'APPROVED',
    description: 'Découverte des pratiques DevOps en entreprise.',
    organizer: {
      id: 2,
      firstName: 'Olivier',
      lastName: 'Martin',
    },
    createdAt: new Date(now - 10 * day).toISOString(),
    updatedAt: new Date(now - 5 * day).toISOString(),
  },
  {
    id: 2,
    title: 'Tournoi de football',
    location: 'Stade universitaire de Pau',
    startAt: new Date(now + 5 * day).toISOString(),
    endAt: new Date(now + 5 * day + 3 * hour).toISOString(),
    capacity: 30,
    remainingPlaces: 0,
    price: 5,
    status: 'APPROVED',
    description: 'Tournoi de football entre étudiants du campus.',
    organizer: {
      id: 3,
      firstName: 'Lucas',
      lastName: 'Bernard',
    },
    createdAt: new Date(now - 8 * day).toISOString(),
    updatedAt: new Date(now - 3 * day).toISOString(),
  },
  {
    id: 3,
    title: 'Atelier développement web',
    location: 'Campus UPPA Anglet, salle informatique',
    startAt: new Date(now - 4 * day).toISOString(),
    endAt: new Date(now - 4 * day + 2 * hour).toISOString(),
    capacity: 25,
    remainingPlaces: 5,
    price: null,
    status: 'APPROVED',
    description: 'Initiation au développement avec Vue.js.',
    organizer: {
      id: 2,
      firstName: 'Olivier',
      lastName: 'Martin',
    },
    createdAt: new Date(now - 15 * day).toISOString(),
    updatedAt: new Date(now - 10 * day).toISOString(),
  },
  {
    id: 4,
    title: 'Soirée étudiante',
    location: 'Campus de Bayonne',
    startAt: new Date(now + 8 * day).toISOString(),
    endAt: new Date(now + 8 * day + 4 * hour).toISOString(),
    capacity: 100,
    remainingPlaces: 100,
    price: 10,
    status: 'PENDING',
    description: 'Soirée de rencontre entre étudiants.',
    organizer: {
      id: 4,
      firstName: 'Emma',
      lastName: 'Dupont',
    },
    createdAt: new Date(now - day).toISOString(),
    updatedAt: new Date(now - day).toISOString(),
  },
]