import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module.js';
import { OrganizerRequest } from './organizer-request.entity.js';
import { AdminOrganizerRequestsController, OrganizerRequestsController } from './organizer-requests.controller.js';
import { OrganizerRequestsService } from './organizer-requests.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([OrganizerRequest]), UsersModule],
  controllers: [OrganizerRequestsController, AdminOrganizerRequestsController],
  providers: [OrganizerRequestsService],
})
export class OrganizerRequestsModule {}
