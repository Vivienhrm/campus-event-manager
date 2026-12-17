import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ListEventsQuery } from './dto/list-events.query.js';
import { EventDetail, EventSummary } from './event-summary.js';
import { EventsService } from './events.service.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  findAll(@Query() query: ListEventsQuery): Promise<EventSummary[]> {
    return this.eventsService.findPublic(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<EventDetail> {
    return this.eventsService.findPublicById(id);
  }
}
