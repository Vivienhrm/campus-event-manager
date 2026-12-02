import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '../users/user.entity.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

describe('AuthController', () => {
  let controller: AuthController;
  // Fake AuthService: the controller only passes the body on and returns the result
  const authService = { register: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('register passes the body to AuthService and returns the created user', async () => {
    const dto = { email: 'marie@univ-pau.fr', password: 'motdepasse', firstName: 'Marie', lastName: 'Dupont' };
    const created = { id: 1, email: dto.email, firstName: 'Marie', lastName: 'Dupont', role: Role.MEMBER };
    authService.register.mockResolvedValue(created);

    expect(await controller.register(dto)).toEqual(created);
    expect(authService.register).toHaveBeenCalledWith(dto);
  });
});
