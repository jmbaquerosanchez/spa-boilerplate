import { test as base, expect } from '@playwright/test';
import { getResponse, type RequestHandler } from 'msw';
import { handlers } from '../src/test/handlers';

interface Fixtures {
  /** A test that provokes an error on purpose turns it off with `test.use()`. */
  cleanConsole: boolean;
  /**
   * The messages that a test expects in the console, in order, like the one that Chrome writes on
   * its own for a response with an error status. Any other one fails it.
   */
  expectedConsole: string[];
  consoleGuard: undefined;
  network: {
    /** Adds responses for the current test, like `server.use()` of MSW. */
    use: (...added: RequestHandler[]) => void;
  };
}

/** Every browser test fails if it writes to the console or makes a request without a fixed response. */
export const test = base.extend<Fixtures>({
  cleanConsole: [true, { option: true }],
  expectedConsole: [[], { option: true }],

  consoleGuard: [
    async ({ context, cleanConsole, expectedConsole }, use) => {
      const messages: string[] = [];
      context.on('console', (message) => {
        messages.push(`${message.type()}: ${message.text()}`);
      });
      context.on('weberror', (webError) => {
        messages.push(`uncaught: ${webError.error().message}`);
      });

      await use(undefined);

      if (cleanConsole) {
        expect(messages, 'messages in the console').toEqual(expectedConsole);
      }
    },
    { auto: true },
  ],

  network: [
    async ({ context, baseURL }, use) => {
      const currentHandlers = [...handlers];
      const unansweredRequests: string[] = [];

      await context.route(
        (url) => url.origin !== baseURL,
        async (route) => {
          const method = route.request().method();
          const url = route.request().url();
          const response = await getResponse(
            currentHandlers,
            new Request(url, { method }),
          );
          if (!response) {
            unansweredRequests.push(`${method} ${url}`);
            await route.abort();
            return;
          }
          await route.fulfill({
            status: response.status,
            headers: Object.fromEntries(response.headers),
            body: Buffer.from(await response.arrayBuffer()),
          });
        },
      );

      await use({
        use: (...added) => {
          currentHandlers.unshift(...added);
        },
      });

      expect(unansweredRequests, 'requests without a fixed response').toEqual(
        [],
      );
    },
    { auto: true },
  ],
});

export { expect };
