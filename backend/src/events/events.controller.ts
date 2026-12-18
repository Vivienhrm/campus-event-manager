import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';
import { Roles } from '../auth/roles/roles.decorator.js';
import { RolesGuard } from '../auth/roles/roles.guard.js';
import { Role } from '../users/user.entity.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { ListEventsQuery } from './dto/list-events.query.js';
import { ListMyEventsQuery } from './dto/list-my-events.query.js';
import { ReviewEventDto } from './dto/review-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { AdminEventSummary, EventDetail, EventSummary, MyEventDetail, MyEventSummary } from './event-summary.js';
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

  @Post()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.ORGANIZER)
  create(@Body() dto: CreateEventDto, @Req() request: AuthenticatedRequest): Promise<EventDetail> {
    return this.eventsService.create(request.user.sub, dto);
  }

  @Patch(':id')
  @UseGuards(AuthGuard)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEventDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<EventDetail> {
    return this.eventsService.update(id, request.user, dto);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  cancel(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest): Promise<EventDetail> {
    return this.eventsService.cancel(id, request.user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard)
  remove(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest): Promise<void> {
    return this.eventsService.remove(id, request.user);
  }
}

@Controller('users/me/events')
@UseGuards(AuthGuard, RolesGuard)
@Roles(Role.ORGANIZER)
export class MyEventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  findMine(@Query() query: ListMyEventsQuery, @Req() request: AuthenticatedRequest): Promise<MyEventSummary[]> {
    return this.eventsService.findMine(request.user.sub, query.status);
  }

  @Get(':id')
  findMineById(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest): Promise<MyEventDetail> {
    return this.eventsService.findMineById(request.user.sub, id);
  }
}

@Controller('admin/events')
@UseGuards(AuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminEventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  findAll(@Query() query: ListMyEventsQuery): Promise<AdminEventSummary[]> {
    return this.eventsService.findForAdmin(query.status);
  }

  @Patch(':id/status')
  review(@Param('id', ParseIntPipe) id: number, @Body() dto: ReviewEventDto): Promise<EventDetail> {
    return this.eventsService.review(id, dto.status);
  }
}
