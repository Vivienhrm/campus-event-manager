import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Registration } from '../registrations/registration.entity.js';
import { Event, EventStatus } from './event.entity.js';
import { EventsService } from './events.service.js';

describe('EventsService', () => {
  let service: EventsService;
  const now = new Date('2026-12-17T12:00:00Z');

  const events = { find: vi.fn(), findOne: vi.fn() };
  const rawCounts = vi.fn();
  const queryBuilder = {
    select: vi.fn().mockReturnThis(),
    addSelect: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    groupBy: vi.fn().mockReturnThis(),
    getRawMany: rawCounts,
  };
  const registrations = { createQueryBuilder: vi.fn(() => queryBuilder) };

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
});
