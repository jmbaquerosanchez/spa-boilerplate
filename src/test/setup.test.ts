import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { apiUrl, imagesUrl } from './handlers';
import { server } from './server';

const unanswered = `${apiUrl}/unanswered`;

describe('network guard', () => {
  test('a request gets its fixed response', async () => {
    server.use(http.get(unanswered, () => HttpResponse.json({ id: 42 })));

    const response = await fetch(unanswered);

    expect(await response.json()).toEqual({ id: 42 });
  });

  test.fails(
    'a request without a fixed response fails the test, even if the code catches the error',
    async () => {
      await fetch(unanswered).catch(() => undefined);
    },
  );

  test.fails(
    'a request for an image without a fixed response also fails the test',
    async () => {
      await fetch(`${imagesUrl}/unanswered.png`).catch(() => undefined);
    },
  );
});

describe('console guard', () => {
  test.fails('anything written to the console fails the test', () => {
    console.warn('unexpected');
  });
});
