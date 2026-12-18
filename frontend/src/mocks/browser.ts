import { createEventHandler } from './createEventHandler'
import { organizerHandlers } from './organizerHandlers'
import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'
import { registrationHandlers } from './registrationHandlers'
import { withdrawalHandler } from './withdrawalHandler'

export const worker = setupWorker(
  ...handlers,
  ...registrationHandlers,
  withdrawalHandler,
  ...organizerHandlers,
  createEventHandler,
)
