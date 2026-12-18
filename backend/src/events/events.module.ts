import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Registration } from '../registrations/registration.entity.js';
import { UsersModule } from '../users/users.module.js';
import { Event } from './event.entity.js';
import { EventsService } from './events.service.js';
import { AdminEventsController, EventsController, MyEventsController } from './events.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Event, Registration]), UsersModule],
  providers: [EventsService],
  controllers: [EventsController, MyEventsController, AdminEventsController],
})
export class EventsModule {}
