import { UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';
import { Role } from './user.entity.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

describe('UsersController', () => {
  let controller: UsersController;
  const usersService = { findById: vi.fn() };
  // What AuthGuard would have put in the request for a valid token
  const request = { user: { sub: 3, role: Role.MEMBER } } as AuthenticatedRequest;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: usersService }],
    })
      // The guard is tested on its own
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('me returns the user of the token, without the password hash', async () => {
    usersService.findById.mockResolvedValue({
      id: 3, email: 'marie@univ-pau.fr', firstName: 'Marie', lastName: 'Dupont', role: Role.MEMBER, passwordHash: 'hash',
    });

    const user = await controller.me(request);

    expect(usersService.findById).toHaveBeenCalledWith(3);
    expect(user).toEqual({ id: 3, email: 'marie@univ-pau.fr', firstName: 'Marie', lastName: 'Dupont', role: Role.MEMBER });
  });

  it('me answers 401 if the account no longer exists', async () => {
    usersService.findById.mockResolvedValue(null);
    await expect(controller.me(request)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});