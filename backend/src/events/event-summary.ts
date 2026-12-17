import { Event } from './event.entity.js';

export interface EventSummary {
  id: number;
  title: string;
  location: string;
  startAt: Date;
  endAt: Date;
  capacity: number;
  remainingPlaces: number;
  price: number | null;
  status: Event['status'];
}

export function toEventSummary(event: Event, registrationsCount: number): EventSummary {
  return {
    id: event.id,
    title: event.title,
    location: event.location,
    startAt: event.startAt,
    endAt: event.endAt,
    capacity: event.capacity,
    remainingPlaces: Math.max(event.capacity - registrationsCount, 0),
    price: event.price === null ? null : Number(event.price),
    status: event.status,
  };
}
