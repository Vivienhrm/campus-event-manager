import { mockEvents } from './events'
import type { EventDetail } from '../types/event'

const storageKey = 'campus.mockRegistrations'

// Structure interne d'une inscription simulée
export interface MockRegistration {
  id: number
  userId: number
  eventId: number
  registeredAt: string
}

// Récupérer toutes les inscriptions simulées
export function getRegistrations(): MockRegistration[] {
  const data = localStorage.getItem(storageKey)

  return data ? JSON.parse(data) : []
}

// Sauvegarder les inscriptions
export function saveRegistrations(
  registrations: MockRegistration[],
) {
  localStorage.setItem(
    storageKey,
    JSON.stringify(registrations),
  )
}

// Calculer les places restantes
export function getRemainingPlaces(event: EventDetail): number {
  const registrations = getRegistrations()

  const count = registrations.filter(
    registration => registration.eventId === event.id,
  ).length

  return Math.max(0, event.remainingPlaces - count)
}

// Récupérer les événements avec les places actualisées
export function getUpdatedEvents(): EventDetail[] {
  return mockEvents.map(event => ({
    ...event,
    remainingPlaces: getRemainingPlaces(event),
  }))
}

// Vérifier si un utilisateur est déjà inscrit
export function isAlreadyRegistered(
  userId: number,
  eventId: number,
): boolean {
  return getRegistrations().some(
    registration =>
      registration.userId === userId &&
      registration.eventId === eventId,
  )
}