import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Event, EventStatus } from '../events/event.entity.js';
import { Registration } from './registration.entity.js';
import { RegistrationView, toRegistrationView } from './registration-view.js';

@Injectable()
export class RegistrationsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Registration)
    private readonly registrations: Repository<Registration>,
  ) {}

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

  async unregister(userId: number, eventId: number, now = new Date()): Promise<void> {
    const registration = await this.registrations.findOne({
      where: { user: { id: userId }, event: { id: eventId } },
      relations: { event: true },
    });

    if (!registration) {
      throw new NotFoundException('Registration not found');
    }

    if (registration.event.startAt <= now) {
      throw new ConflictException('Event has already started');
    }

    await this.registrations.remove(registration);
  }
}
