import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Role, User } from '../users/user.entity.js';
import { OrganizerRequest, OrganizerRequestStatus } from './organizer-request.entity.js';
import { OrganizerRequestsService } from './organizer-requests.service.js';

describe('OrganizerRequestsService', () => {
  let service: OrganizerRequestsService;
  const now = new Date('2026-12-17T12:00:00Z');

  const requests = {
    existsBy: vi.fn(),
    find: vi.fn(),
    create: vi.fn((data) => data),
    save: vi.fn((data) => Promise.resolve({ id: 4, status: OrganizerRequestStatus.PENDING, createdAt: now, ...data })),
  };
  const manager = { findOne: vi.fn(), save: vi.fn((_entity, data) => Promise.resolve(data)) };
  const dataSource = { transaction: vi.fn((work) => work(manager)) };

  const user = (role = Role.MEMBER) =>
    ({ id: 3, email: 'marie@univ-pau.fr', firstName: 'Marie', lastName: 'Membre', role, tokenVersion: 0 }) as User;
  const pending = (overrides: Partial<OrganizerRequest> = {}) =>
    ({
      id: 4,
      motivation: 'Je préside le BDE et souhaite publier nos soirées.',
      status: OrganizerRequestStatus.PENDING,
      createdAt: now,
      reviewedAt: null,
      user: user(),
      ...overrides,
    }) as OrganizerRequest;

  beforeEach(async () => {
    vi.clearAllMocks();
    requests.existsBy.mockResolvedValue(false);
    manager.findOne.mockResolvedValue(pending());
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrganizerRequestsService,
        { provide: DataSource, useValue: dataSource },
        { provide: getRepositoryToken(OrganizerRequest), useValue: requests },
      ],
    }).compile();

    service = module.get<OrganizerRequestsService>(OrganizerRequestsService);
  });

  describe('create', () => {
    it('saves a pending request for the user', async () => {
      const result = await service.create(3, Role.MEMBER, 'Je préside le BDE et souhaite publier nos soirées.');

      expect(requests.save).toHaveBeenCalledWith(expect.objectContaining({ user: { id: 3 } }));
      expect(result).toEqual({
        id: 4,
        motivation: 'Je préside le BDE et souhaite publier nos soirées.',
        status: OrganizerRequestStatus.PENDING,
        createdAt: now,
        reviewedAt: null,
      });
    });

    it('answers 403 to an organizer or above', async () => {
      await expect(service.create(3, Role.ORGANIZER, 'x'.repeat(20))).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('answers 409 when a request is already pending', async () => {
      requests.existsBy.mockResolvedValue(true);
      await expect(service.create(3, Role.MEMBER, 'x'.repeat(20))).rejects.toBeInstanceOf(ConflictException);
    });
  });

  it('findMine lists the requests of the user, newest first, without the user', async () => {
    requests.find.mockResolvedValue([pending({ user: undefined })]);

    const result = await service.findMine(3);

    expect(requests.find).toHaveBeenCalledWith(expect.objectContaining({ order: { createdAt: 'DESC', id: 'DESC' } }));
    expect(result[0]).not.toHaveProperty('user');
  });

  it('findAll lists pending requests by default, oldest first, with the user without passwordHash', async () => {
    requests.find.mockResolvedValue([pending({ user: { ...user(), passwordHash: 'hash' } as User })]);

    const result = await service.findAll();

    expect(requests.find).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: OrganizerRequestStatus.PENDING }, order: { createdAt: 'ASC', id: 'ASC' } }),
    );
    expect(result[0].user).toEqual({ id: 3, email: 'marie@univ-pau.fr', firstName: 'Marie', lastName: 'Membre', role: Role.MEMBER });
  });

  describe('review', () => {
    it('accepting makes the user an organizer and revokes their tokens', async () => {
      const result = await service.review(4, OrganizerRequestStatus.ACCEPTED, now);

      expect(manager.save).toHaveBeenCalledWith(User, expect.objectContaining({ role: Role.ORGANIZER, tokenVersion: 1 }));
      expect(result).toMatchObject({ status: OrganizerRequestStatus.ACCEPTED, reviewedAt: now, user: { role: Role.ORGANIZER } });
    });

    it('refusing leaves the user unchanged', async () => {
      const result = await service.review(4, OrganizerRequestStatus.REJECTED, now);

      expect(manager.save).not.toHaveBeenCalledWith(User, expect.anything());
      expect(result).toMatchObject({ status: OrganizerRequestStatus.REJECTED, user: { role: Role.MEMBER } });
    });

    it('answers 404 when the request does not exist', async () => {
      manager.findOne.mockResolvedValue(null);
      await expect(service.review(4, OrganizerRequestStatus.ACCEPTED)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('answers 409 when the request was already reviewed', async () => {
      manager.findOne.mockResolvedValue(pending({ status: OrganizerRequestStatus.REJECTED }));
      await expect(service.review(4, OrganizerRequestStatus.ACCEPTED)).rejects.toThrow('Request already reviewed');
    });

    it('answers 409 when accepting a user who is already an organizer', async () => {
      manager.findOne.mockResolvedValue(pending({ user: user(Role.ORGANIZER) }));
      await expect(service.review(4, OrganizerRequestStatus.ACCEPTED)).rejects.toThrow('User is already an organizer');
    });
  });
});
