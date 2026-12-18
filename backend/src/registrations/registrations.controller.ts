import { Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';
import { ListMyRegistrationsQuery } from './dto/list-my-registrations.query.js';
import { RegistrationView } from './registration-view.js';
import { RegistrationsService } from './registrations.service.js';

@Controller('events/:id/registrations')
@UseGuards(AuthGuard)
export class RegistrationsController {
  constructor(private readonly registrationsService: RegistrationsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  register(@Param('id', ParseIntPipe) eventId: number, @Req() request: AuthenticatedRequest): Promise<RegistrationView> {
    return this.registrationsService.register(request.user.sub, eventId);
  }

  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  unregister(@Param('id', ParseIntPipe) eventId: number, @Req() request: AuthenticatedRequest): Promise<void> {
    return this.registrationsService.unregister(request.user.sub, eventId);
  }
}

@Controller('users/me/registrations')
@UseGuards(AuthGuard)
export class MyRegistrationsController {
  constructor(private readonly registrationsService: RegistrationsService) {}

  @Get()
  findMine(@Query() query: ListMyRegistrationsQuery, @Req() request: AuthenticatedRequest): Promise<RegistrationView[]> {
    return this.registrationsService.findMine(request.user.sub, query);
  }
}
