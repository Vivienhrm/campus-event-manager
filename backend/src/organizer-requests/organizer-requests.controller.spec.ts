import { Test, TestingModule } from '@nestjs/testing';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';
import { RolesGuard } from '../auth/roles/roles.guard.js';
import { Role } from '../users/user.entity.js';
import { OrganizerRequestStatus } from './organizer-request.entity.js';
import { AdminOrganizerRequestsController, OrganizerRequestsController } from './organizer-requests.controller.js';
import { OrganizerRequestsService } from './organizer-requests.service.js';

describe('OrganizerRequests controllers', () => {
  let controller: OrganizerRequestsController;
  let adminController: AdminOrganizerRequestsController;
  const service = { create: vi.fn(), findMine: vi.fn(), findAll: vi.fn(), review: vi.fn() };
  const request = { user: { sub: 3, role: Role.MEMBER, ver: 0 } } as AuthenticatedRequest;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrganizerRequestsController, AdminOrganizerRequestsController],
      providers: [{ provide: OrganizerRequestsService, useValue: service }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(OrganizerRequestsController);
    adminController = module.get(AdminOrganizerRequestsController);
  });

  it('create uses the user and the role of the token', async () => {
    await controller.create({ motivation: 'x'.repeat(20) }, request);
    expect(service.create).toHaveBeenCalledWith(3, Role.MEMBER, 'x'.repeat(20));
  });

  it('findMine uses the user of the token', async () => {
    await controller.findMine(request);
    expect(service.findMine).toHaveBeenCalledWith(3);
  });

  it('findAll passes the status filter', async () => {
    await adminController.findAll({ status: OrganizerRequestStatus.ACCEPTED });
    expect(service.findAll).toHaveBeenCalledWith(OrganizerRequestStatus.ACCEPTED);
  });

  it('review passes the request id and the decision', async () => {
    await adminController.review(4, { decision: OrganizerRequestStatus.REJECTED });
    expect(service.review).toHaveBeenCalledWith(4, OrganizerRequestStatus.REJECTED);
  });
});
