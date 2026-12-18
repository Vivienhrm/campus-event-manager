import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { hasRole } from '../auth/roles/roles.guard.js';
import { toPublicUser, type PublicUser } from '../users/public-user.js';
import { Role, User } from '../users/user.entity.js';
import { OrganizerRequest, OrganizerRequestStatus } from './organizer-request.entity.js';

export interface OrganizerRequestView {
  id: number;
  motivation: string;
  status: OrganizerRequestStatus;
  createdAt: Date;
  reviewedAt: Date | null;
  user?: PublicUser;
}

function toView({ id, motivation, status, createdAt, reviewedAt }: OrganizerRequest): OrganizerRequestView {
  return { id, motivation, status, createdAt, reviewedAt };
}

function toAdminView(request: OrganizerRequest): OrganizerRequestView {
  return { ...toView(request), user: toPublicUser(request.user) };
}

@Injectable()
export class OrganizerRequestsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(OrganizerRequest)
    private readonly requests: Repository<OrganizerRequest>,
  ) {}

  async create(userId: number, role: Role, motivation: string): Promise<OrganizerRequestView> {
    if (hasRole(role, Role.ORGANIZER)) {
      throw new ForbiddenException('Already an organizer');
    }
    if (await this.requests.existsBy({ user: { id: userId }, status: OrganizerRequestStatus.PENDING })) {
      throw new ConflictException('A request is already pending');
    }
    const saved = await this.requests.save(this.requests.create({ user: { id: userId }, motivation, reviewedAt: null }));
    return toView(saved);
  }

  async findMine(userId: number): Promise<OrganizerRequestView[]> {
    const requests = await this.requests.find({
      where: { user: { id: userId } },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return requests.map(toView);
  }

  async findAll(status = OrganizerRequestStatus.PENDING): Promise<OrganizerRequestView[]> {
    const requests = await this.requests.find({
      where: { status },
      relations: { user: true },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return requests.map(toAdminView);
  }

  review(id: number, decision: OrganizerRequestStatus, now = new Date()): Promise<OrganizerRequestView> {
    return this.dataSource.transaction(async (manager) => {
      const request = await manager.findOne(OrganizerRequest, {
        where: { id },
        relations: { user: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!request) {
        throw new NotFoundException('Request not found');
      }
      if (request.status !== OrganizerRequestStatus.PENDING) {
        throw new ConflictException('Request already reviewed');
      }
      if (decision === OrganizerRequestStatus.ACCEPTED) {
        if (hasRole(request.user.role, Role.ORGANIZER)) {
          throw new ConflictException('User is already an organizer');
        }
        request.user.role = Role.ORGANIZER;
        request.user.tokenVersion += 1;
        await manager.save(User, request.user);
      }
      request.status = decision;
      request.reviewedAt = now;
      return toAdminView(await manager.save(OrganizerRequest, request));
    });
  }
}
