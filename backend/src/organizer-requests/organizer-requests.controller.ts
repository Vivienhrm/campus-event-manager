import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';
import { Roles } from '../auth/roles/roles.decorator.js';
import { RolesGuard } from '../auth/roles/roles.guard.js';
import { Role } from '../users/user.entity.js';
import { CreateOrganizerRequestDto } from './dto/create-organizer-request.dto.js';
import { ListOrganizerRequestsQuery } from './dto/list-organizer-requests.query.js';
import { ReviewOrganizerRequestDto } from './dto/review-organizer-request.dto.js';
import { OrganizerRequestsService, type OrganizerRequestView } from './organizer-requests.service.js';

@Controller('organizer-requests')
@UseGuards(AuthGuard)
export class OrganizerRequestsController {
  constructor(private readonly organizerRequestsService: OrganizerRequestsService) {}

  @Post()
  create(@Body() dto: CreateOrganizerRequestDto, @Req() request: AuthenticatedRequest): Promise<OrganizerRequestView> {
    return this.organizerRequestsService.create(request.user.sub, request.user.role, dto.motivation);
  }

  @Get('me')
  findMine(@Req() request: AuthenticatedRequest): Promise<OrganizerRequestView[]> {
    return this.organizerRequestsService.findMine(request.user.sub);
  }
}

@Controller('admin/organizer-requests')
@UseGuards(AuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminOrganizerRequestsController {
  constructor(private readonly organizerRequestsService: OrganizerRequestsService) {}

  @Get()
  findAll(@Query() query: ListOrganizerRequestsQuery): Promise<OrganizerRequestView[]> {
    return this.organizerRequestsService.findAll(query.status);
  }

  @Patch(':id')
  review(@Param('id', ParseIntPipe) id: number, @Body() dto: ReviewOrganizerRequestDto): Promise<OrganizerRequestView> {
    return this.organizerRequestsService.review(id, dto.decision);
  }
}
