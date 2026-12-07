import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '../users/user.entity.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

describe('AuthController', () => {
  let controller: AuthController;
  // Fake AuthService: the controller only passes the body on and returns the result
  const authService = { register: vi.fn(), login: vi.fn() };
  const user = { id: 1, email: 'marie@univ-pau.fr', firstName: 'Marie', lastName: 'Dupont', role: Role.MEMBER };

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
    authService.register.mockResolvedValue(user);

    expect(await controller.register(dto)).toEqual(user);
    expect(authService.register).toHaveBeenCalledWith(dto);
  });

  it('login passes the body to AuthService and returns the token and user', async () => {
    const dto = { email: 'marie@univ-pau.fr', password: 'motdepasse' };
    authService.login.mockResolvedValue({ accessToken: 'jwt', user });

    expect(await controller.login(dto)).toEqual({ accessToken: 'jwt', user });
    expect(authService.login).toHaveBeenCalledWith(dto);
  });
});
