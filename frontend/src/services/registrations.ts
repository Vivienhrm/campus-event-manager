import { api } from '../api'
import type { Registration } from '../types/registration'

// US06 : s'inscrire à un événement
export async function registerToEvent(
  eventId: number,
  token: string,
): Promise<Registration> {
  return api<Registration>(
    `/events/${eventId}/registrations`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  )
}

// Récupérer les inscriptions de l'utilisateur connecté
export async function getMyRegistrations(
  token: string,
  when: 'upcoming' | 'past' = 'upcoming',
): Promise<Registration[]> {
  return api<Registration[]>(
    `/users/me/registrations?when=${when}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  )
}