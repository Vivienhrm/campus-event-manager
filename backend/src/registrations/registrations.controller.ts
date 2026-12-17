import { Controller, Delete, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';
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
