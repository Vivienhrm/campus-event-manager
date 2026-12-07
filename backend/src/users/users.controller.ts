import { Controller, Get, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';
import { PublicUser, toPublicUser } from './public-user.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @UseGuards(AuthGuard) // reserved to logged-in users
  async me(@Req() request: AuthenticatedRequest): Promise<PublicUser> {
    const user = await this.usersService.findById(request.user.sub);

    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    return toPublicUser(user);
  }
}