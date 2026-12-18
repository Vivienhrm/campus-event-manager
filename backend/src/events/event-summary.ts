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

export interface EventDetail extends EventSummary {
  description: string;
  organizer: { id: number; firstName: string; lastName: string };
  createdAt: Date;
  updatedAt: Date;
}

export function toEventDetail(event: Event, registrationsCount: number): EventDetail {
  return {
    ...toEventSummary(event, registrationsCount),
    description: event.description,
    organizer: {
      id: event.organizer.id,
      firstName: event.organizer.firstName,
      lastName: event.organizer.lastName,
    },
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

export interface MyEventSummary extends EventSummary {
  registrationsCount: number;
}

export interface MyEventDetail extends EventDetail {
  registrationsCount: number;
  estimatedRevenue: number;
  registrants: { id: number; firstName: string; lastName: string; registeredAt: Date }[];
}

export interface AdminEventSummary extends EventSummary {
  organizer: EventDetail['organizer'];
  createdAt: Date;
}
