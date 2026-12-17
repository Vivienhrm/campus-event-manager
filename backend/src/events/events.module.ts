import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Registration } from '../registrations/registration.entity.js';
import { Event } from './event.entity.js';
import { EventsService } from './events.service.js';
import { EventsController } from './events.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Event, Registration])],
  providers: [EventsService],
  controllers: [EventsController],
})
export class EventsModule {}
