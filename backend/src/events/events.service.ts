import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { And, FindOperator, FindOptionsWhere, LessThan, Like, MoreThanOrEqual, Repository } from 'typeorm';
import type { JwtPayload } from '../auth/auth.service.js';
import { hasRole } from '../auth/roles/roles.guard.js';
import { Registration } from '../registrations/registration.entity.js';
import { Role } from '../users/user.entity.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { ListEventsQuery } from './dto/list-events.query.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { Event, EventStatus } from './event.entity.js';
import { AdminEventSummary, EventDetail, EventSummary, MyEventDetail, MyEventSummary, toEventDetail, toEventSummary } from './event-summary.js';

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event)
    private readonly events: Repository<Event>,
    @InjectRepository(Registration)
    private readonly registrations: Repository<Registration>,
  ) {}

  async findPublic(query: ListEventsQuery, now = new Date()): Promise<EventSummary[]> {
    const upcoming = (query.when ?? 'upcoming') === 'upcoming';

    const dates: FindOperator<Date>[] = [upcoming ? MoreThanOrEqual(now) : LessThan(now)];
    if (query.from) dates.push(MoreThanOrEqual(new Date(query.from)));
    if (query.to) dates.push(LessThan(new Date(query.to)));

    const base: FindOptionsWhere<Event> = { status: EventStatus.APPROVED, startAt: And(...dates) };

    const keyword = query.q?.trim();
    const where = keyword
      ? [
          { ...base, title: Like(`%${escapeLike(keyword)}%`) },
          { ...base, description: Like(`%${escapeLike(keyword)}%`) },
        ]
      : base;

    const events = await this.events.find({
      where,
      order: { startAt: upcoming ? 'ASC' : 'DESC', id: 'ASC' },
    });

    const counts = await this.countRegistrations(events.map((event) => event.id));
    return events.map((event) => toEventSummary(event, counts.get(event.id) ?? 0));
  }

  async findPublicById(id: number): Promise<EventDetail> {
    const event = await this.events.findOne({
      where: { id, status: EventStatus.APPROVED },
      relations: { organizer: true },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    const counts = await this.countRegistrations([event.id]);
    return toEventDetail(event, counts.get(event.id) ?? 0);
  }

  async create(organizerId: number, dto: CreateEventDto, now = new Date()): Promise<EventDetail> {
    checkDates(new Date(dto.startAt), new Date(dto.endAt), now);
    const saved = await this.events.save(
      this.events.create({ ...dto, price: dto.price?.toString() ?? null, organizer: { id: organizerId } }),
    );
    return toEventDetail(await this.events.findOneOrFail({ where: { id: saved.id }, relations: { organizer: true } }), 0);
  }

  async findMine(organizerId: number, status?: EventStatus): Promise<MyEventSummary[]> {
    const events = await this.events.find({
      where: { organizer: { id: organizerId }, ...(status && { status }) },
      order: { startAt: 'ASC', id: 'ASC' },
    });
    const counts = await this.countRegistrations(events.map((event) => event.id));
    return events.map((event) => {
      const count = counts.get(event.id) ?? 0;
      return { ...toEventSummary(event, count), registrationsCount: count };
    });
  }

  async findMineById(organizerId: number, id: number): Promise<MyEventDetail> {
    const event = await this.events.findOne({
      where: { id, organizer: { id: organizerId } },
      relations: { organizer: true },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    const registrations = await this.registrations.find({
      where: { event: { id } },
      relations: { user: true },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    const count = registrations.length;
    return {
      ...toEventDetail(event, count),
      registrationsCount: count,
      estimatedRevenue: Math.round(count * Number(event.price ?? 0) * 100) / 100,
      registrants: registrations.map(({ user, createdAt }) => ({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        registeredAt: createdAt,
      })),
    };
  }

  async update(id: number, user: JwtPayload, dto: UpdateEventDto, now = new Date()): Promise<EventDetail> {
    const event = await this.findEditable(id, user);
    if (event.status === EventStatus.CANCELLED) {
      throw new ConflictException('Event is cancelled');
    }
    const startAt = dto.startAt ? new Date(dto.startAt) : event.startAt;
    const endAt = dto.endAt ? new Date(dto.endAt) : event.endAt;
    checkDates(startAt, endAt, dto.startAt ? now : undefined);

    const count = (await this.countRegistrations([id])).get(id) ?? 0;
    if (dto.capacity !== undefined && dto.capacity < count) {
      throw new ConflictException('Capacity below current registrations');
    }

    const { price, ...fields } = dto;
    Object.assign(event, Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)), {
      startAt,
      endAt,
    });
    if (price !== undefined) {
      event.price = price?.toString() ?? null;
    }
    if (!hasRole(user.role, Role.ADMIN) && event.status !== EventStatus.PENDING) {
      event.status = EventStatus.PENDING;
    }
    return toEventDetail(await this.events.save(event), count);
  }

  async cancel(id: number, user: JwtPayload, now = new Date()): Promise<EventDetail> {
    const event = await this.findEditable(id, user);
    if (event.status === EventStatus.CANCELLED || event.startAt <= now) {
      throw new ConflictException('Event cannot be cancelled');
    }
    event.status = EventStatus.CANCELLED;
    const count = (await this.countRegistrations([id])).get(id) ?? 0;
    return toEventDetail(await this.events.save(event), count);
  }

  async remove(id: number, user: JwtPayload): Promise<void> {
    await this.events.remove(await this.findEditable(id, user));
  }

  async findForAdmin(status = EventStatus.PENDING): Promise<AdminEventSummary[]> {
    const events = await this.events.find({
      where: { status },
      relations: { organizer: true },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    const counts = await this.countRegistrations(events.map((event) => event.id));
    return events.map((event) => {
      const { organizer, createdAt } = toEventDetail(event, 0);
      return { ...toEventSummary(event, counts.get(event.id) ?? 0), organizer, createdAt };
    });
  }

  async review(id: number, status: EventStatus): Promise<EventDetail> {
    const event = await this.events.findOne({ where: { id }, relations: { organizer: true } });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    if (event.status !== EventStatus.PENDING) {
      throw new ConflictException('Event is not pending');
    }
    event.status = status;
    const count = (await this.countRegistrations([id])).get(id) ?? 0;
    return toEventDetail(await this.events.save(event), count);
  }

  private async findEditable(id: number, user: JwtPayload): Promise<Event> {
    const event = await this.events.findOne({ where: { id }, relations: { organizer: true } });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    if (event.organizer.id !== user.sub && !hasRole(user.role, Role.ADMIN)) {
      throw new ForbiddenException('Not your event');
    }
    return event;
  }

  private async countRegistrations(eventIds: number[]): Promise<Map<number, number>> {
    if (eventIds.length === 0) return new Map();

    const rows: { eventId: number; count: string }[] = await this.registrations
      .createQueryBuilder('registration')
      .select('registration.eventId', 'eventId')
      .addSelect('COUNT(*)', 'count')
      .where('registration.eventId IN (:...eventIds)', { eventIds })
      .groupBy('registration.eventId')
      .getRawMany();

    return new Map(rows.map((row) => [Number(row.eventId), Number(row.count)]));
  }
}

function checkDates(startAt: Date, endAt: Date, now?: Date): void {
  const errors: string[] = [];
  if (now && startAt <= now) errors.push('startAt must be in the future');
  if (endAt <= startAt) errors.push('endAt must be after startAt');
  if (errors.length) throw new BadRequestException(errors);
}

function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}
