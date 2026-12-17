import { Test, TestingModule } from '@nestjs/testing';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';
import { Role } from '../users/user.entity.js';
import { RegistrationsController } from './registrations.controller.js';
import { RegistrationsService } from './registrations.service.js';

describe('RegistrationsController', () => {
  let controller: RegistrationsController;
  const registrationsService = { register: vi.fn(), unregister: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RegistrationsController],
      providers: [{ provide: RegistrationsService, useValue: registrationsService }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<RegistrationsController>(RegistrationsController);
  });

  it('register uses the user of the token and the event of the URL', async () => {
    const view = { id: 10 };
    registrationsService.register.mockResolvedValue(view);
    const request = { user: { sub: 3, role: Role.MEMBER, ver: 0 } } as AuthenticatedRequest;

    expect(await controller.register(1, request)).toBe(view);
    expect(registrationsService.register).toHaveBeenCalledWith(3, 1);
  });

  it('unregister uses the user of the token and the event of the URL', async () => {
    const request = { user: { sub: 3, role: Role.MEMBER, ver: 0 } } as AuthenticatedRequest;

    await controller.unregister(1, request);

    expect(registrationsService.unregister).toHaveBeenCalledWith(3, 1);
  });
});
