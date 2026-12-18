import { Test, TestingModule } from '@nestjs/testing';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';
import { RolesGuard } from '../auth/roles/roles.guard.js';
import { Role } from '../users/user.entity.js';
import { EventStatus } from './event.entity.js';
import { AdminEventsController, EventsController, MyEventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

describe('Events controllers', () => {
  let controller: EventsController;
  let myController: MyEventsController;
  let adminController: AdminEventsController;
  const eventsService = {
    findPublic: vi.fn(),
    findPublicById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    cancel: vi.fn(),
    remove: vi.fn(),
    findMine: vi.fn(),
    findMineById: vi.fn(),
    findForAdmin: vi.fn(),
    review: vi.fn(),
  };
  const request = { user: { sub: 2, role: Role.ORGANIZER, ver: 0 } } as AuthenticatedRequest;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EventsController, MyEventsController, AdminEventsController],
      providers: [{ provide: EventsService, useValue: eventsService }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(EventsController);
    myController = module.get(MyEventsController);
    adminController = module.get(AdminEventsController);
  });

  it('findAll passes the query parameters to EventsService and returns the list', async () => {
    const list = [{ id: 1, title: 'Afterwork' }];
    eventsService.findPublic.mockResolvedValue(list);

    expect(await controller.findAll({ when: 'past', q: 'bde' })).toBe(list);
    expect(eventsService.findPublic).toHaveBeenCalledWith({ when: 'past', q: 'bde' });
  });

  it('findOne passes the id to EventsService and returns the detail', async () => {
    const detail = { id: 1, title: 'Afterwork' };
    eventsService.findPublicById.mockResolvedValue(detail);

    expect(await controller.findOne(1)).toBe(detail);
    expect(eventsService.findPublicById).toHaveBeenCalledWith(1);
  });

  it('create makes the user of the token the organizer', async () => {
    const dto = { title: 'Afterwork' } as never;
    await controller.create(dto, request);
    expect(eventsService.create).toHaveBeenCalledWith(2, dto);
  });

  it('update, cancel and remove pass the id and the user of the token', async () => {
    await controller.update(1, { title: 'Nouveau' }, request);
    await controller.cancel(1, request);
    await controller.remove(1, request);

    expect(eventsService.update).toHaveBeenCalledWith(1, request.user, { title: 'Nouveau' });
    expect(eventsService.cancel).toHaveBeenCalledWith(1, request.user);
    expect(eventsService.remove).toHaveBeenCalledWith(1, request.user);
  });

  it('my events routes use the user of the token', async () => {
    await myController.findMine({ status: EventStatus.PENDING }, request);
    await myController.findMineById(1, request);

    expect(eventsService.findMine).toHaveBeenCalledWith(2, EventStatus.PENDING);
    expect(eventsService.findMineById).toHaveBeenCalledWith(2, 1);
  });

  it('admin routes pass the status filter and the decision', async () => {
    await adminController.findAll({ status: EventStatus.REJECTED });
    await adminController.review(1, { status: EventStatus.APPROVED });

    expect(eventsService.findForAdmin).toHaveBeenCalledWith(EventStatus.REJECTED);
    expect(eventsService.review).toHaveBeenCalledWith(1, EventStatus.APPROVED);
  });
});
