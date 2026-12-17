import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Event, EventStatus } from '../events/event.entity.js';
import { Registration } from './registration.entity.js';
import { RegistrationsService } from './registrations.service.js';

describe('RegistrationsService', () => {
  let service: RegistrationsService;
  const now = new Date('2026-12-17T12:00:00Z');

  const manager = {
    findOne: vi.fn(),
    existsBy: vi.fn(),
    countBy: vi.fn(),
    create: vi.fn((_entity, data) => data),
    save: vi.fn((data) => Promise.resolve({ id: 10, createdAt: now, ...data })),
  };
  const dataSource = { transaction: vi.fn((work) => work(manager)) };
  const rawCounts = vi.fn();
  const queryBuilder = {
    select: vi.fn().mockReturnThis(),
    addSelect: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    groupBy: vi.fn().mockReturnThis(),
    getRawMany: rawCounts,
  };
  const registrations = {
    findOne: vi.fn(),
    remove: vi.fn(),
    find: vi.fn(),
    createQueryBuilder: vi.fn(() => queryBuilder),
  };

  const event = (overrides: Partial<Event> = {}) =>
    ({
      id: 1,
      title: 'Conférence',
      location: 'Anglet',
      startAt: new Date('2027-04-08T12:00:00Z'),
      endAt: new Date('2027-04-08T14:00:00Z'),
      capacity: 2,
      price: null,
      status: EventStatus.APPROVED,
      ...overrides,
    }) as Event;

  beforeEach(async () => {
    vi.clearAllMocks();
    manager.findOne.mockResolvedValue(event());
    manager.existsBy.mockResolvedValue(false);
    manager.countBy.mockResolvedValue(0);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RegistrationsService,
        { provide: DataSource, useValue: dataSource },
        { provide: getRepositoryToken(Registration), useValue: registrations },
      ],
    }).compile();

    service = module.get<RegistrationsService>(RegistrationsService);
  });

  it('registers the user and returns the event with one place less', async () => {
    manager.countBy.mockResolvedValue(1);

    const result = await service.register(3, 1, now);

    expect(manager.save).toHaveBeenCalledWith({ user: { id: 3 }, event: { id: 1 } });
    expect(result).toMatchObject({ id: 10, registeredAt: now, event: { id: 1, remainingPlaces: 0 } });
  });

  it('locks the approved event inside a transaction', async () => {
    await service.register(3, 1, now);

    expect(dataSource.transaction).toHaveBeenCalled();
    expect(manager.findOne).toHaveBeenCalledWith(Event, {
      where: { id: 1, status: EventStatus.APPROVED },
      lock: { mode: 'pessimistic_write' },
    });
  });

  it('answers 404 when the event does not exist or is not approved', async () => {
    manager.findOne.mockResolvedValue(null);
    await expect(service.register(3, 1, now)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('refuses an event that has already started (409)', async () => {
    manager.findOne.mockResolvedValue(event({ startAt: new Date('2026-12-01T10:00:00Z') }));
    await expect(service.register(3, 1, now)).rejects.toThrow('Event has already started');
  });

  it('refuses a second registration of the same user (409)', async () => {
    manager.existsBy.mockResolvedValue(true);
    await expect(service.register(3, 1, now)).rejects.toThrow('Already registered');
  });

  it('refuses a full event (409)', async () => {
    manager.countBy.mockResolvedValue(2);
    await expect(service.register(3, 1, now)).rejects.toBeInstanceOf(ConflictException);
    expect(manager.save).not.toHaveBeenCalled();
  });

  describe('unregister', () => {
    const registration = (startAt: string) => ({ id: 10, event: event({ startAt: new Date(startAt) }) });

    it('removes the registration of the user for this event', async () => {
      const found = registration('2027-04-08T12:00:00Z');
      registrations.findOne.mockResolvedValue(found);

      await service.unregister(3, 1, now);

      expect(registrations.findOne).toHaveBeenCalledWith({
        where: { user: { id: 3 }, event: { id: 1 } },
        relations: { event: true },
      });
      expect(registrations.remove).toHaveBeenCalledWith(found);
    });

    it('answers 404 when the user is not registered', async () => {
      registrations.findOne.mockResolvedValue(null);
      await expect(service.unregister(3, 1, now)).rejects.toThrow('Registration not found');
    });

    it('refuses once the event has started (409)', async () => {
      registrations.findOne.mockResolvedValue(registration('2026-12-01T10:00:00Z'));
      await expect(service.unregister(3, 1, now)).rejects.toThrow('Event has already started');
      expect(registrations.remove).not.toHaveBeenCalled();
    });
  });

  describe('findMine', () => {
    it('only asks for the registrations of the user', async () => {
      registrations.find.mockResolvedValue([]);
      await service.findMine(3, {}, now);
      expect(registrations.find.mock.calls[0][0].where.user).toEqual({ id: 3 });
    });

    it('sorts upcoming registrations by event date ascending by default', async () => {
      registrations.find.mockResolvedValue([]);
      await service.findMine(3, {}, now);
      expect(registrations.find.mock.calls[0][0].order).toEqual({ event: { startAt: 'ASC' }, id: 'ASC' });
    });

    it('sorts past registrations by event date descending', async () => {
      registrations.find.mockResolvedValue([]);
      await service.findMine(3, { when: 'past' }, now);
      expect(registrations.find.mock.calls[0][0].order).toEqual({ event: { startAt: 'DESC' }, id: 'ASC' });
    });

    it('returns each registration with its event and remaining places, cancelled events included', async () => {
      registrations.find.mockResolvedValue([
        { id: 10, createdAt: now, event: event({ id: 1, capacity: 2 }) },
        { id: 11, createdAt: now, event: event({ id: 2, capacity: 5, status: EventStatus.CANCELLED }) },
      ]);
      rawCounts.mockResolvedValue([
        { eventId: 1, count: '2' },
        { eventId: 2, count: '1' },
      ]);

      const result = await service.findMine(3, {}, now);

      expect(result.map((r) => [r.id, r.event.id, r.event.remainingPlaces, r.event.status])).toEqual([
        [10, 1, 0, EventStatus.APPROVED],
        [11, 2, 4, EventStatus.CANCELLED],
      ]);
    });

    it('does not count anything when the user has no registration', async () => {
      registrations.find.mockResolvedValue([]);
      expect(await service.findMine(3, {}, now)).toEqual([]);
      expect(registrations.createQueryBuilder).not.toHaveBeenCalled();
    });
  });
});
