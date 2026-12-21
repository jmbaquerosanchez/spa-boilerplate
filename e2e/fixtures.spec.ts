import { http, HttpResponse } from 'msw';
import { apiUrl } from '../src/test/handlers';
import { expect, test } from './fixtures';

const unanswered = `${apiUrl}/unanswered`;

test.describe('network guard', () => {
  // Chrome also writes the blocked request to the console. Without this, the test that expects a
  // failure would pass because of the console guard.
  test.use({ cleanConsole: false });

  test('a request gets its fixed response', async ({ page, network }) => {
    network.use(http.get(unanswered, () => HttpResponse.json({ id: 42 })));
    await page.goto('/');

    const body = await page.evaluate(
      async (url) => (await fetch(url)).json() as Promise<unknown>,
      unanswered,
    );

    expect(body).toEqual({ id: 42 });
  });

  test.fail(
    'a request without a fixed response fails the test, even if the code catches the error',
    async ({ page }) => {
      await page.goto('/');
      await page.evaluate(
        (url) =>
          fetch(url).then(
            () => undefined,
            () => undefined,
          ),
        unanswered,
      );
    },
  );
});

test.describe('console guard', () => {
  test.fail(
    'anything written to the console fails the test',
    async ({ page }) => {
      await page.goto('/');
      await page.evaluate(() => {
        console.info('unexpected');
      });
    },
  );

  test.describe('with a message that the test expects', () => {
    test.use({ expectedConsole: ['info: expected'] });

    test('the message does not fail the test', async ({ page }) => {
      await page.goto('/');
      await page.evaluate(() => {
        console.info('expected');
      });
    });

    test.fail('another one still fails it', async ({ page }) => {
      await page.goto('/');
      await page.evaluate(() => {
        console.info('expected');
        console.info('unexpected');
      });
    });
  });

  test.fail('an uncaught error fails the test', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      setTimeout(() => {
        throw new Error('unexpected');
      });
    });
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve)));
  });
});
