import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'
import { registrationHandlers } from './registrationHandlers'

export const worker = setupWorker(
  ...handlers,
  ...registrationHandlers,
)