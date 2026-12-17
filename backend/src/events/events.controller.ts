import { Controller, Get, Query } from '@nestjs/common';
import { ListEventsQuery } from './dto/list-events.query.js';
import { EventSummary } from './event-summary.js';
import { EventsService } from './events.service.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  findAll(@Query() query: ListEventsQuery): Promise<EventSummary[]> {
    return this.eventsService.findPublic(query);
  }
}
