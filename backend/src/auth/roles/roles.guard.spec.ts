import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../../users/user.entity.js';
import { RolesGuard } from './roles.guard.js';

describe('RolesGuard', () => {
  const reflector = { getAllAndOverride: vi.fn() };
  const guard = new RolesGuard(reflector as unknown as Reflector);
  const context = (role: Role) =>
    ({
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => ({ user: { sub: 1, role, ver: 0 } }) }),
    }) as unknown as ExecutionContext;

  it('lets everyone through when the route has no @Roles()', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    expect(guard.canActivate(context(Role.MEMBER))).toBe(true);
  });

  it('lets through the required role and the roles above it', () => {
    reflector.getAllAndOverride.mockReturnValue(Role.ADMIN);
    expect(guard.canActivate(context(Role.ADMIN))).toBe(true);
    expect(guard.canActivate(context(Role.SUPERADMIN))).toBe(true);
  });

  it('answers 403 to a role below the required one', () => {
    reflector.getAllAndOverride.mockReturnValue(Role.ADMIN);
    expect(() => guard.canActivate(context(Role.ORGANIZER))).toThrow(ForbiddenException);
  });
});
