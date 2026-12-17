import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Event, EventStatus } from '../events/event.entity.js';
import { Registration } from './registration.entity.js';
import { RegistrationView, toRegistrationView } from './registration-view.js';

@Injectable()
export class RegistrationsService {
  constructor(private readonly dataSource: DataSource) {}

  register(userId: number, eventId: number, now = new Date()): Promise<RegistrationView> {
    return this.dataSource.transaction(async (manager) => {
      const event = await manager.findOne(Event, {
        where: { id: eventId, status: EventStatus.APPROVED },
        lock: { mode: 'pessimistic_write' },
      });

      if (!event) {
        throw new NotFoundException('Event not found');
      }

      if (event.startAt <= now) {
        throw new ConflictException('Event has already started');
      }

      if (await manager.existsBy(Registration, { user: { id: userId }, event: { id: eventId } })) {
        throw new ConflictException('Already registered');
      }

      const taken = await manager.countBy(Registration, { event: { id: eventId } });
      if (taken >= event.capacity) {
        throw new ConflictException('Event is full');
      }

      const registration = await manager.save(
        manager.create(Registration, { user: { id: userId }, event: { id: eventId } }),
      );

      return toRegistrationView(registration, event, taken + 1);
    });
  }
}
