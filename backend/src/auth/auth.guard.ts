import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { UsersService } from '../users/users.service.js';
import type { JwtPayload } from './auth.service.js';

export interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

// Put @UseGuards(AuthGuard) on a route to reserve it for logged-in users.
// A route without it stays public (visitors).
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Missing token'); // 401
    }

    let payload: JwtPayload;
    try {
      // Checks the signature jwt and the expiration date
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token'); // 401
    }

    // Revoked token: the account was deleted, or the user logged out since (tokenVersion changed)
    const user = await this.usersService.findById(payload.sub);
    if (!user || user.tokenVersion !== payload.ver) {
      throw new UnauthorizedException('Invalid or expired token'); // 401
    }

    request.user = payload;
    return true;
  }

  // "Authorization: Bearer <token>" = "<token>"
  private extractToken(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
