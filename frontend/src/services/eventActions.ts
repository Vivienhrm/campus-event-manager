import { api } from '../api'
import type { EventDetail } from '../types/event'
import { parisISO, type NewEvent } from './createEvent'

const paris = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
export function localTime(iso: string) {
  return paris.format(new Date(iso)).replace(' ', 'T')
}

// Garder les secondes et le décalage d'origine pour les horaires non modifiés.
type Editable = Omit<NewEvent, "description"> & { description?: string }
export function changes(event: Editable, form: NewEvent, count: number) {
  const patch: Partial<NewEvent> = {}
  for (const key of ['title', 'description', 'location'] as const) {
    const value = form[key].trim()
    if (key === 'description' && event.description == null && !value) continue
    if (!value || (key === 'title' && value.length < 3)) throw new Error('Vérifie le titre, la description et le lieu.')
    if (value !== event[key]?.trim()) patch[key] = value
  }
  if (!Number.isSafeInteger(form.capacity) || form.capacity < Math.max(1, count))
    throw new Error('La capacité doit couvrir toutes les inscriptions et prévoir au moins une place.')
  if (form.capacity !== event.capacity) patch.capacity = form.capacity
  if (form.price !== null && (!Number.isFinite(form.price) || form.price < 0 || Number(form.price.toFixed(2)) !== form.price))
    throw new Error('Vérifie le prix indiqué.')
  if (form.price !== event.price) patch.price = form.price
  for (const key of ['startAt', 'endAt'] as const) {
    if (form[key] !== localTime(event[key])) patch[key] = parisISO(form[key])
  }
  if (patch.startAt && Date.parse(patch.startAt) <= Date.now()) throw new Error('Choisis un début dans le futur.')
  if (Date.parse(patch.endAt ?? event.endAt) <= Date.parse(patch.startAt ?? event.startAt))
    throw new Error('La fin doit être après le début.')
  if (!Object.keys(patch).length) throw new Error('Aucune modification à enregistrer.')
  return patch
}

export function updateEvent(id: number, token: string, patch: Partial<NewEvent>) {
  return api<EventDetail>(`/events/${id}`, {
    method: 'PATCH', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
}

export function cancelEvent(id: number, token: string) {
  return api<EventDetail>(`/events/${id}/cancel`, {
    method: 'POST', headers: { Authorization: 'Bearer ' + token },
  })
}

export function deleteEvent(id: number, token: string) {
  return api<void>(`/events/${id}`, {
    method: 'DELETE', headers: { Authorization: 'Bearer ' + token },
  })
}
