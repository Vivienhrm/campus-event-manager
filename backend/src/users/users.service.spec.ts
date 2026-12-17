import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Role, User } from './user.entity.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;
  // Fake repository: no database, we only check what the service asks for
  const repo = {
    findOneBy: vi.fn(),
    create: vi.fn((data: Partial<User>) => data),
    save: vi.fn((user: Partial<User>) => Promise.resolve({ id: 1, role: Role.MEMBER, ...user })),
    increment: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService, { provide: getRepositoryToken(User), useValue: repo }],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('finds a user by email', async () => {
    repo.findOneBy.mockResolvedValue({ id: 1, email: 'a@univ-pau.fr' });
    const user = await service.findByEmail('a@univ-pau.fr');
    expect(repo.findOneBy).toHaveBeenCalledWith({ email: 'a@univ-pau.fr' });
    expect(user?.id).toBe(1);
  });

  it('returns null when the email is unknown', async () => {
    repo.findOneBy.mockResolvedValue(null);
    expect(await service.findByEmail('nobody@univ-pau.fr')).toBeNull();
  });

  it('finds a user by id', async () => {
    repo.findOneBy.mockResolvedValue({ id: 7 });
    await service.findById(7);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id: 7 });
  });

  it('creates a user with the MEMBER role by default', async () => {
    const user = await service.create({
      email: 'new@univ-pau.fr',
      passwordHash: 'hash',
      firstName: 'New',
      lastName: 'User',
    });
    expect(repo.save).toHaveBeenCalled();
    expect(user.role).toBe(Role.MEMBER);
  });

  it('increments the token version of a user', async () => {
    await service.incrementTokenVersion(7);
    expect(repo.increment).toHaveBeenCalledWith({ id: 7 }, 'tokenVersion', 1);
  });
});
