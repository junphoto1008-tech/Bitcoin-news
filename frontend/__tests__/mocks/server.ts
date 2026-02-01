// MSW server setup
import { setupServer } from 'msw/node'
import { handlers } from './handlers'

// Export the server with specific options for Vitest/jsdom compatibility
export const mockServer = setupServer(
  ...handlers,
  {
    onUnhandledRequest: 'warn',
  }
)
