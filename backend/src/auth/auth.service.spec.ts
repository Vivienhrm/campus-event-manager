import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import { Role } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;
  // Fakes: no database, no real signing
  const usersService = {
    findByEmail: vi.fn(),
    create: vi.fn((data) => Promise.resolve({ id: 1, role: Role.MEMBER, createdAt: new Date(), ...data })),
    incrementTokenVersion: vi.fn(),
  };
  const jwtService = { signAsync: vi.fn().mockResolvedValue('signed.jwt.token') };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    const dto = { email: ' Marie@Univ-Pau.fr ', password: 'motdepasse', firstName: 'Marie', lastName: 'Dupont' };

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

  describe('login', () => {
    const storedUser = async () => ({
      id: 3,
      email: 'marie@univ-pau.fr',
      firstName: 'Marie',
      lastName: 'Dupont',
      role: Role.MEMBER,
      tokenVersion: 2,
      passwordHash: await bcrypt.hash('motdepasse', 4),
    });

    it('returns a token and the public user for valid credentials', async () => {
      usersService.findByEmail.mockResolvedValue(await storedUser());
      const result = await service.login({ email: 'Marie@Univ-Pau.fr', password: 'motdepasse' });

      expect(usersService.findByEmail).toHaveBeenCalledWith('marie@univ-pau.fr');
      expect(jwtService.signAsync).toHaveBeenCalledWith({ sub: 3, role: Role.MEMBER, ver: 2 });
      expect(result.accessToken).toBe('signed.jwt.token');
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('refuses a wrong password with a 401', async () => {
      usersService.findByEmail.mockResolvedValue(await storedUser());
      await expect(service.login({ email: 'marie@univ-pau.fr', password: 'mauvais-mdp' })).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('refuses an unknown email with the same 401', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      await expect(service.login({ email: 'inconnu@univ-pau.fr', password: 'motdepasse' })).rejects.toThrow(
        'Invalid credentials',
      );
    });
  });

  describe('logout', () => {
    it('increments the token version of the user, revoking their tokens', async () => {
      await service.logout(3);
      expect(usersService.incrementTokenVersion).toHaveBeenCalledWith(3);
    });
  });
});
