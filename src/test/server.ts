import { setupServer } from 'msw/node';
import { handlers } from './handlers';

/** Answers the requests of the module and view tests. A test adds its own with `server.use()`. */
export const server = setupServer(...handlers);
