import { Body, Controller, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { PublicUser } from '../users/public-user.js';
import { AuthGuard, type AuthenticatedRequest } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

// Routes under /api/auth (contract: docs/api/auth.md)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // US03 — POST /api/auth/register → 201 + User, 400 invalid body, 409 email taken
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  register(@Body() dto: RegisterDto): Promise<PublicUser> {
    return this.authService.register(dto);
  }

  // US04 — POST /api/auth/login → 200 + { accessToken, user }, 400 invalid body, 401 wrong credentials
  @Post('login')
  @HttpCode(HttpStatus.OK) // a POST answers 201 by default; logging in creates nothing
  login(@Body() dto: LoginDto): Promise<{ accessToken: string; user: PublicUser }> {
    return this.authService.login(dto);
  }

  // POST /api/auth/logout → 204, 401 without a valid token
  // Revokes every token of the user: the frontend must also forget its own
  @Post('logout')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Req() request: AuthenticatedRequest): Promise<void> {
    return this.authService.logout(request.user.sub);
  }
}
