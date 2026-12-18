import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Registration } from '../registrations/registration.entity.js';
import { Role } from '../users/user.entity.js';
import { Event, EventStatus } from './event.entity.js';
import { EventsService } from './events.service.js';

describe('EventsService', () => {
  let service: EventsService;
  const now = new Date('2026-12-17T12:00:00Z');

  const events = {
    find: vi.fn(),
    findOne: vi.fn(),
    findOneOrFail: vi.fn(),
    create: vi.fn((data) => data),
    save: vi.fn((data) => Promise.resolve({ id: 7, ...data })),
    remove: vi.fn(),
  };
  const rawCounts = vi.fn();
  const queryBuilder = {
    select: vi.fn().mockReturnThis(),
    addSelect: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    groupBy: vi.fn().mockReturnThis(),
    getRawMany: rawCounts,
  };
  const registrations = { createQueryBuilder: vi.fn(() => queryBuilder), find: vi.fn() };

  const event = (id: number, overrides: Partial<Event> = {}) =>
    ({
      id,
      title: `Event ${id}`,
      description: 'desc',
      location: 'Pau',
      startAt: new Date('2027-04-08T12:00:00Z'),
      endAt: new Date('2027-04-08T14:00:00Z'),
      capacity: 2,
      price: null,
      status: EventStatus.APPROVED,
      ...overrides,
    }) as Event;

  beforeEach(async () => {
    vi.clearAllMocks();
    events.find.mockResolvedValue([]);
    rawCounts.mockResolvedValue([]);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        { provide: getRepositoryToken(Event), useValue: events },
        { provide: getRepositoryToken(Registration), useValue: registrations },
      ],
    }).compile();

    service = module.get<EventsService>(EventsService);
  });

  it('only asks for approved events', async () => {
    await service.findPublic({}, now);
    const { where } = events.find.mock.calls[0][0];
    expect(where.status).toBe(EventStatus.APPROVED);
  });

  it('sorts upcoming events by date ascending by default', async () => {
    await service.findPublic({}, now);
    expect(events.find.mock.calls[0][0].order).toEqual({ startAt: 'ASC', id: 'ASC' });
  });

  it('sorts past events by date descending', async () => {
    await service.findPublic({ when: 'past' }, now);
    expect(events.find.mock.calls[0][0].order).toEqual({ startAt: 'DESC', id: 'ASC' });
  });

  it('searches the keyword in the title OR the description', async () => {
    await service.findPublic({ q: 'devops' }, now);
    const { where } = events.find.mock.calls[0][0];
    expect(where).toHaveLength(2);
    expect(where[0].title.value).toBe('%devops%');
    expect(where[1].description.value).toBe('%devops%');
  });

  it('searches % and _ literally, not as wildcards', async () => {
    await service.findPublic({ q: '100%' }, now);
    expect(events.find.mock.calls[0][0].where[0].title.value).toBe('%100\\%%');
  });

  it('computes the remaining places and sends the price as a number', async () => {
    events.find.mockResolvedValue([event(1, { capacity: 2, price: '5.00' }), event(2, { capacity: 3 })]);
    rawCounts.mockResolvedValue([{ eventId: 1, count: '2' }]);

    const result = await service.findPublic({}, now);

    expect(result.map((e) => [e.id, e.remainingPlaces, e.price])).toEqual([
      [1, 0, 5],
      [2, 3, null],
    ]);
    expect(result[0]).not.toHaveProperty('description');
  });

  it('does not query the registrations when no event matches', async () => {
    await service.findPublic({}, now);
    expect(registrations.createQueryBuilder).not.toHaveBeenCalled();
  });

  describe('findPublicById', () => {
    const organizer = { id: 2, firstName: 'Olivier', lastName: 'Organisateur', email: 'o@univ-pau.fr', passwordHash: 'hash' };

    it('only looks for an approved event, with its organizer', async () => {
      events.findOne.mockResolvedValue(event(1, { organizer } as Partial<Event>));
      await service.findPublicById(1);
      expect(events.findOne).toHaveBeenCalledWith({
        where: { id: 1, status: EventStatus.APPROVED },
        relations: { organizer: true },
      });
    });

    it('returns the detail with the description, the organizer and the remaining places', async () => {
      events.findOne.mockResolvedValue(event(1, { capacity: 2, organizer } as Partial<Event>));
      rawCounts.mockResolvedValue([{ eventId: 1, count: '1' }]);

      const detail = await service.findPublicById(1);

      expect(detail.description).toBe('desc');
      expect(detail.remainingPlaces).toBe(1);
      expect(detail.organizer).toEqual({ id: 2, firstName: 'Olivier', lastName: 'Organisateur' });
    });

    it('answers 404 when the event does not exist or is not approved', async () => {
      events.findOne.mockResolvedValue(null);
      await expect(service.findPublicById(99)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('organizer management', () => {
    const organizer = { id: 2, firstName: 'Olivier', lastName: 'Organisateur' };
    const owner = { sub: 2, role: Role.ORGANIZER, ver: 0 };
    const otherOrganizer = { sub: 5, role: Role.ORGANIZER, ver: 0 };
    const admin = { sub: 3, role: Role.ADMIN, ver: 0 };
    const mine = (overrides: Partial<Event> = {}) => event(1, { organizer, ...overrides } as Partial<Event>);
    const body = {
      title: 'Afterwork',
      description: 'desc',
      location: 'Pau',
      startAt: '2027-04-08T14:00:00+02:00',
      endAt: '2027-04-08T16:00:00+02:00',
      capacity: 10,
      price: 5.5,
    };

    beforeEach(() => {
      events.findOne.mockResolvedValue(mine());
      events.findOneOrFail.mockResolvedValue(mine({ status: EventStatus.PENDING, capacity: 10 }));
    });

    it('create saves a pending event owned by the caller', async () => {
      const detail = await service.create(2, body, now);

      expect(events.save).toHaveBeenCalledWith(expect.objectContaining({ organizer: { id: 2 }, price: '5.5' }));
      expect(events.save.mock.calls[0][0]).not.toHaveProperty('status');
      expect(detail).toMatchObject({ status: EventStatus.PENDING, remainingPlaces: 10 });
    });

    it('create refuses a past start or an end before the start (400)', async () => {
      await expect(service.create(2, { ...body, startAt: '2026-01-01T10:00:00Z' }, now)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      await expect(service.create(2, { ...body, endAt: body.startAt }, now)).rejects.toThrow(BadRequestException);
    });

    it('findMine lists my events with their registrations count', async () => {
      events.find.mockResolvedValue([mine()]);
      rawCounts.mockResolvedValue([{ eventId: 1, count: '2' }]);

      const result = await service.findMine(2);

      expect(events.find.mock.calls[0][0].where).toEqual({ organizer: { id: 2 } });
      expect(result[0]).toMatchObject({ id: 1, registrationsCount: 2, remainingPlaces: 0 });
    });

    it('findMineById returns the registrants and the estimated revenue', async () => {
      events.findOne.mockResolvedValue(mine({ price: '5.50' }));
      registrations.find.mockResolvedValue([
        { createdAt: now, user: { id: 1, firstName: 'Marie', lastName: 'Membre', passwordHash: 'hash' } },
        { createdAt: now, user: { id: 4, firstName: 'Bob', lastName: 'B', passwordHash: 'hash' } },
      ]);

      const detail = await service.findMineById(2, 1);

      expect(events.findOne).toHaveBeenCalledWith({ where: { id: 1, organizer: { id: 2 } }, relations: { organizer: true } });
      expect(detail).toMatchObject({ registrationsCount: 2, estimatedRevenue: 11 });
      expect(detail.registrants[0]).toEqual({ id: 1, firstName: 'Marie', lastName: 'Membre', registeredAt: now });
    });

    it('findMineById answers 404 for an event that is not mine', async () => {
      events.findOne.mockResolvedValue(null);
      await expect(service.findMineById(2, 1)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('an update by the organizer sends an approved event back to PENDING', async () => {
      const detail = await service.update(1, owner, { title: 'Nouveau titre', location: undefined }, now);
      expect(detail).toMatchObject({ title: 'Nouveau titre', location: 'Pau', status: EventStatus.PENDING });
    });

    it('an update by an admin keeps the status', async () => {
      const detail = await service.update(1, admin, { title: 'Nouveau titre' }, now);
      expect(detail.status).toBe(EventStatus.APPROVED);
    });

    it('update answers 403 to another organizer, 409 for a cancelled event or a capacity too low', async () => {
      await expect(service.update(1, otherOrganizer, { title: 'x' }, now)).rejects.toBeInstanceOf(ForbiddenException);

      events.findOne.mockResolvedValue(mine({ status: EventStatus.CANCELLED }));
      await expect(service.update(1, owner, { title: 'x' }, now)).rejects.toThrow('Event is cancelled');

      events.findOne.mockResolvedValue(mine());
      rawCounts.mockResolvedValue([{ eventId: 1, count: '2' }]);
      await expect(service.update(1, owner, { capacity: 1 }, now)).rejects.toThrow('Capacity below current registrations');
    });

    it('cancel sets CANCELLED, and refuses an event already cancelled or started', async () => {
      expect((await service.cancel(1, owner, now)).status).toBe(EventStatus.CANCELLED);

      events.findOne.mockResolvedValue(mine({ startAt: new Date('2026-12-01T10:00:00Z') }));
      await expect(service.cancel(1, owner, now)).rejects.toBeInstanceOf(ConflictException);
    });

    it('remove deletes the event, 404 if it does not exist', async () => {
      await service.remove(1, admin);
      expect(events.remove).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));

      events.findOne.mockResolvedValue(null);
      await expect(service.remove(1, owner)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('admin moderation', () => {
    const organizer = { id: 2, firstName: 'Olivier', lastName: 'Organisateur', email: 'o@univ-pau.fr', passwordHash: 'hash' };
    const pending = (overrides: Partial<Event> = {}) =>
      event(1, { organizer, status: EventStatus.PENDING, createdAt: now, ...overrides } as Partial<Event>);

    it('findForAdmin lists pending events by default, oldest first, with their organizer', async () => {
      events.find.mockResolvedValue([pending()]);

      const result = await service.findForAdmin();

      expect(events.find.mock.calls[0][0]).toMatchObject({
        where: { status: EventStatus.PENDING },
        order: { createdAt: 'ASC', id: 'ASC' },
      });
      expect(result[0]).toMatchObject({ id: 1, createdAt: now, organizer: { id: 2, firstName: 'Olivier', lastName: 'Organisateur' } });
      expect(result[0].organizer).not.toHaveProperty('passwordHash');
      expect(result[0]).not.toHaveProperty('description');
    });

    it('review approves or rejects a pending event', async () => {
      events.findOne.mockResolvedValue(pending());
      expect((await service.review(1, EventStatus.APPROVED)).status).toBe(EventStatus.APPROVED);

      events.findOne.mockResolvedValue(pending());
      expect((await service.review(1, EventStatus.REJECTED)).status).toBe(EventStatus.REJECTED);
    });

    it('review answers 404 for an unknown event and 409 for an event that is not pending', async () => {
      events.findOne.mockResolvedValue(null);
      await expect(service.review(1, EventStatus.APPROVED)).rejects.toBeInstanceOf(NotFoundException);

      events.findOne.mockResolvedValue(pending({ status: EventStatus.APPROVED }));
      await expect(service.review(1, EventStatus.REJECTED)).rejects.toThrow('Event is not pending');
    });
  });
});
