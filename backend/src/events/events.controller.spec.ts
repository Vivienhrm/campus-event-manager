import { Test, TestingModule } from '@nestjs/testing';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

describe('EventsController', () => {
  let controller: EventsController;
  const eventsService = { findPublic: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [{ provide: EventsService, useValue: eventsService }],
    }).compile();

    controller = module.get<EventsController>(EventsController);
  });

  it('findAll passes the query parameters to EventsService and returns the list', async () => {
    const list = [{ id: 1, title: 'Afterwork' }];
    eventsService.findPublic.mockResolvedValue(list);

    expect(await controller.findAll({ when: 'past', q: 'bde' })).toBe(list);
    expect(eventsService.findPublic).toHaveBeenCalledWith({ when: 'past', q: 'bde' });
  });
});
