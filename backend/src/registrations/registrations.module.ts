import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module.js';
import { Registration } from './registration.entity.js';
import { RegistrationsService } from './registrations.service.js';
import { MyRegistrationsController, RegistrationsController } from './registrations.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Registration]), UsersModule],
  providers: [RegistrationsService],
  controllers: [RegistrationsController, MyRegistrationsController],
})
export class RegistrationsModule {}
