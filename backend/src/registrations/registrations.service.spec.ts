import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { Event, EventStatus } from '../events/event.entity.js';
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
      providers: [RegistrationsService, { provide: DataSource, useValue: dataSource }],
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
});
