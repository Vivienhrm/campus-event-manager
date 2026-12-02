import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { PublicUser } from '../users/public-user.js';
import { AuthService } from './auth.service.js';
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
}
