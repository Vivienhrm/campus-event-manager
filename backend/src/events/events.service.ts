import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { And, FindOperator, FindOptionsWhere, LessThan, Like, MoreThanOrEqual, Repository } from 'typeorm';
import { Registration } from '../registrations/registration.entity.js';
import { ListEventsQuery } from './dto/list-events.query.js';
import { Event, EventStatus } from './event.entity.js';
import { EventDetail, EventSummary, toEventDetail, toEventSummary } from './event-summary.js';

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

function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}
