import { api, postJson } from '../api'
import type { EventDetail } from '../types/event'

export type NewEvent = Pick<EventDetail,
  'title' | 'description' | 'location' | 'startAt' | 'endAt' | 'capacity' | 'price'>

export function createEvent(body: NewEvent, token: string) {
  return api<EventDetail>('/events', {
    ...postJson(body),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
  })
}

// Une saisie datetime-local est une heure civile, sans fuseau.
// Vérifier les deux décalages possibles à Paris, même si le navigateur est ailleurs.
const paris = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
export function parisISO(value: string) {
  for (const offset of ['+02:00', '+01:00']) {
    const iso = value + ':00' + offset
    const date = new Date(iso)
    if (Number.isFinite(date.getTime()) && paris.format(date).replace(' ', 'T') === value) return iso
  }
  throw new Error('Cet horaire n’existe pas à Paris. Vérifie le changement d’heure.')
}

export function validateEvent(e: NewEvent): string | null {
  if (typeof e.title !== 'string' || e.title.trim().length < 3 || e.title.length > 255)
    return 'Le titre doit contenir entre 3 et 255 caractères.'
  if (typeof e.description !== 'string' || !e.description.trim() || e.description.length > 5000)
    return 'Ajoute une description de 5 000 caractères maximum.'
  if (typeof e.location !== 'string' || !e.location.trim() || e.location.length > 255)
    return 'Indique un lieu de 255 caractères maximum.'
  if (![e.startAt, e.endAt].every(s => typeof s === 'string' &&
    /T.*(Z|[+-]\d\d:\d\d)$/.test(s) && Number.isFinite(Date.parse(s))))
    return 'Vérifie les dates et les horaires.'
  if (Date.parse(e.startAt) <= Date.now()) return 'Choisis un début dans le futur.'
  if (Date.parse(e.endAt) <= Date.parse(e.startAt)) return 'La fin doit être après le début.'
  if (!Number.isSafeInteger(e.capacity) || e.capacity < 1) return 'Prévois au moins une place.'
  if (e.price != null && (!Number.isFinite(e.price) || e.price < 0 ||
    Number(e.price.toFixed(2)) !== e.price)) return 'Indique un tarif positif ou nul avec deux décimales maximum.'
  return null
}
