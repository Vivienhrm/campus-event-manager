import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../../users/user.entity.js';
import type { AuthenticatedRequest } from '../auth.guard.js';
import { Roles } from './roles.decorator.js';

export const ROLE_ORDER = [Role.MEMBER, Role.ORGANIZER, Role.ADMIN, Role.SUPERADMIN];

export function hasRole(role: Role, minimum: Role): boolean {
  return ROLE_ORDER.indexOf(role) >= ROLE_ORDER.indexOf(minimum);
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const minimum = this.reflector.getAllAndOverride(Roles, [context.getHandler(), context.getClass()]);
    if (!minimum) {
      return true;
    }
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!hasRole(user.role, minimum)) {
      throw new ForbiddenException('Insufficient role');
    }
    return true;
  }
}
