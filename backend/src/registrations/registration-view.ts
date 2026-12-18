import { Event } from '../events/event.entity.js';
import { EventSummary, toEventSummary } from '../events/event-summary.js';
import { Registration } from './registration.entity.js';

export interface RegistrationView {
  id: number;
  registeredAt: Date;
  event: EventSummary;
}

export function toRegistrationView(registration: Registration, event: Event, registrationsCount: number): RegistrationView {
  return {
    id: registration.id,
    registeredAt: registration.createdAt,
    event: toEventSummary(event, registrationsCount),
  };
}
