import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import { Role } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;
  // Fake UsersService: no database
  const usersService = {
    findByEmail: vi.fn(),
    create: vi.fn((data) => Promise.resolve({ id: 1, role: Role.MEMBER, createdAt: new Date(), ...data })),
  };

  const dto = { email: ' Marie@Univ-Pau.fr ', password: 'motdepasse', firstName: 'Marie', lastName: 'Dupont' };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [AuthService, { provide: UsersService, useValue: usersService }],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('creates a MEMBER account and returns it without the password hash', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      const user = await service.register(dto);
      expect(user).toEqual({ id: 1, email: 'marie@univ-pau.fr', firstName: 'Marie', lastName: 'Dupont', role: Role.MEMBER });
      expect(user).not.toHaveProperty('passwordHash');
    });

    it('stores a bcrypt hash, never the plain password', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      await service.register(dto);
      const { passwordHash } = usersService.create.mock.calls[0][0];
      expect(passwordHash).not.toBe(dto.password);
      expect(await bcrypt.compare(dto.password, passwordHash)).toBe(true);
    });

    it('normalizes the email (trim + lowercase)', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      await service.register(dto);
      expect(usersService.findByEmail).toHaveBeenCalledWith('marie@univ-pau.fr');
    });

    it('refuses an email already in use with a 409', async () => {
      usersService.findByEmail.mockResolvedValue({ id: 2 });
      await expect(service.register(dto)).rejects.toBeInstanceOf(ConflictException);
      expect(usersService.create).not.toHaveBeenCalled();
    });
  });
});
