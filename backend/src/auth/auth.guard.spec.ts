import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '../users/user.entity.js';
import { AuthGuard } from './auth.guard.js';

describe('AuthGuard', () => {
  // A real JwtService with a test secret: tokens are really signed and verified
  const jwtService = new JwtService({ secret: 'test-secret' });
  const guard = new AuthGuard(jwtService);

  // Minimal fake of what Nest passes to a guard
  const contextFor = (request: { headers: Record<string, string> }) =>
    ({ switchToHttp: () => ({ getRequest: () => request }) }) as unknown as ExecutionContext;

  it('lets a valid token through and puts its content in request.user', async () => {
    const token = await jwtService.signAsync({ sub: 3, role: Role.MEMBER });
    const request: any = { headers: { authorization: `Bearer ${token}` } };

    expect(await guard.canActivate(contextFor(request))).toBe(true);
    expect(request.user).toMatchObject({ sub: 3, role: Role.MEMBER });
  });

  it('refuses a request without Authorization header (401)', async () => {
    await expect(guard.canActivate(contextFor({ headers: {} }))).rejects.toThrow('Missing token');
  });

  it('refuses a header that is not "Bearer <token>" (401)', async () => {
    const request = { headers: { authorization: 'Basic abc123' } };
    await expect(guard.canActivate(contextFor(request))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuses a token signed with another secret (401)', async () => {
    const forged = await new JwtService({ secret: 'not-the-secret' }).signAsync({ sub: 1, role: Role.ADMIN });
    const request = { headers: { authorization: `Bearer ${forged}` } };
    await expect(guard.canActivate(contextFor(request))).rejects.toThrow('Invalid or expired token');
  });

  it('refuses an expired token (401)', async () => {
    const expired = await jwtService.signAsync({ sub: 3, role: Role.MEMBER, exp: Math.floor(Date.now() / 1000) - 60 });
    const request = { headers: { authorization: `Bearer ${expired}` } };
    await expect(guard.canActivate(contextFor(request))).rejects.toThrow('Invalid or expired token');
  });
});
