import { describe, expect, it } from 'vitest'
import { changes, localTime } from '../services/eventActions'

const event = {
  title: 'Atelier', location: 'Pau', description: 'Sérigraphie',
  price: 5, capacity: 20,
  startAt: '2099-07-12T12:00:30.000Z', endAt: '2099-07-12T14:00:30.000Z',
}
const form = { ...event, startAt: localTime(event.startAt), endAt: localTime(event.endAt) }

describe('Modification d’un événement', () => {
  it('conserve les horaires exacts si seul le titre change', () => {
    expect(changes(event, { ...form, title: 'Atelier été' }, 3)).toEqual({ title: 'Atelier été' })
  })
  it('refuse une capacité inférieure aux inscriptions', () => {
    expect(() => changes(event, { ...form, capacity: 2 }, 3)).toThrow(/capacité/)
  })
  it('accepte une capacité égale au nombre d’inscrits', () => {
    expect(changes(event, { ...form, capacity: 3 }, 3)).toEqual({ capacity: 3 })
  })
  it('envoie null si le tarif devient gratuit', () => {
    expect(changes(event, { ...form, price: null }, 3)).toEqual({ price: null })
  })
  it('rejette une fin antérieure au début', () => {
    expect(() => changes(event, { ...form, endAt: '2099-07-12T10:00' }, 3)).toThrow(/fin/)
  })
  it('évite une nouvelle validation sans changement', () => {
    expect(() => changes(event, form, 3)).toThrow(/Aucune modification/)
  })
})

describe('Modification par un administrateur', () => {
  const summary = { ...event, description: undefined }
  it('conserve la description inconnue si le champ reste vide', () => {
    expect(changes(summary, { ...form, description: '', location: 'Anglet' }, 2))
      .toEqual({ location: 'Anglet' })
  })
  it('envoie une nouvelle description si elle est renseignée', () => {
    expect(changes(summary, { ...form, description: 'Nouveau programme' }, 2))
      .toEqual({ description: 'Nouveau programme' })
  })
})
