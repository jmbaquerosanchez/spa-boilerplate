import { http, HttpResponse } from 'msw';
import { apiUrl, imagesUrl } from '../src/test/handlers';
import { expect, test } from './fixtures';

test.describe('content security policy', () => {
  test.describe('what it blocks', () => {
    // Chrome writes each block to the console.
    test.use({ cleanConsole: false });

    test('an inline script does not run', async ({ page }) => {
      await page.goto('/');

      const ran = await page.evaluate(() => {
        const script = document.createElement('script');
        script.text = 'document.body.dataset.ran = "yes"';
        document.body.append(script);
        return document.body.dataset.ran;
      });

      expect(ran).toBeUndefined();
    });

    const blocked = [
      {
        name: 'a script from another site',
        tag: 'script',
        attributes: { src: 'https://example.com/script.js' },
        directive: 'script-src-elem',
      },
      {
        name: 'an inline style',
        tag: 'style',
        attributes: { textContent: 'body { color: red }' },
        directive: 'style-src-elem',
      },
      {
        name: 'a style sheet from another site',
        tag: 'link',
        attributes: { rel: 'stylesheet', href: 'https://example.com/a.css' },
        directive: 'style-src-elem',
      },
      {
        name: 'an image from another site',
        tag: 'img',
        attributes: { src: 'https://example.com/cover.png' },
        directive: 'img-src',
      },
      {
        name: 'a page inside the app',
        tag: 'iframe',
        attributes: { src: 'https://example.com/' },
        directive: 'frame-src',
      },
      {
        name: 'a plugin',
        tag: 'object',
        attributes: { data: 'https://example.com/plugin' },
        directive: 'object-src',
      },
      {
        name: 'a form that sends its data',
        tag: 'form',
        attributes: { action: '/' },
        directive: 'form-action',
      },
      {
        name: 'a change of the base of the URLs',
        tag: 'base',
        attributes: { href: 'https://example.com/' },
        directive: 'base-uri',
      },
    ];

    for (const { name, tag, attributes, directive } of blocked) {
      test(name, async ({ page }) => {
        await page.goto('/');

        const violated = await page.evaluate(
          ([tag, attributes]) =>
            new Promise<string>((resolve) => {
              document.addEventListener('securitypolicyviolation', (event) => {
                resolve(event.effectiveDirective);
              });
              const element = document.createElement(tag);
              document.body.append(Object.assign(element, attributes));
              if (element instanceof HTMLFormElement) element.submit();
            }),
          [tag, attributes] as const,
        );

        expect(violated).toBe(directive);
      });
    }

    test('a request for data to another site', async ({ page }) => {
      await page.goto('/');

      // If the policy let it out, the network guard would fail the test.
      const request = page.evaluate(() => fetch('https://example.com/'));

      await expect(request).rejects.toThrow('Failed to fetch');
    });

    test('another site that embeds the app', async ({
      page,
      context,
      network,
      baseURL,
    }) => {
      const appUrl = new URL('/', baseURL).href;
      // Without it, Chrome already blocks a page on the internet that embeds one on localhost.
      await context.grantPermissions(['local-network-access']);
      network.use(
        http.get('https://example.com/', () =>
          HttpResponse.html(`<iframe src="${appUrl}"></iframe>`),
        ),
      );
      const failedRequest = page.waitForEvent('requestfailed');
      await page.goto('https://example.com/');

      const request = await failedRequest;
      expect(request.url()).toBe(appUrl);
      expect(request.failure()?.errorText).toBe('net::ERR_BLOCKED_BY_RESPONSE');
    });
  });

  test('requests for data reach the API', async ({ page, network }) => {
    const url = `${apiUrl}/data`;
    network.use(http.get(url, () => HttpResponse.json({ id: 42 })));
    await page.goto('/');

    const body = await page.evaluate(
      async (url) => (await fetch(url)).json() as Promise<unknown>,
      url,
    );

    expect(body).toEqual({ id: 42 });
  });

  test('images load from their host', async ({ page, network }) => {
    const url = `${imagesUrl}/image.svg`;
    const image =
      '<svg xmlns="http://www.w3.org/2000/svg" width="42" height="42"/>';
    network.use(
      http.get(url, () =>
        HttpResponse.text(image, {
          headers: { 'Content-Type': 'image/svg+xml' },
        }),
      ),
    );
    await page.goto('/');

    const width = await page.evaluate(async (url) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image.naturalWidth;
    }, url);

    expect(width).toBe(42);
  });
});

test('a missing asset is an error, not the main page', async ({ request }) => {
  const response = await request.get('/assets/missing.js');

  expect(response.status()).toBe(404);
});

test('the browser keeps the files with a hash in their name for a year', async ({
  page,
}) => {
  const [script, styles] = await Promise.all([
    page.waitForResponse(/\.js$/),
    page.waitForResponse(/\.css$/),
    page.goto('/'),
  ]);

  for (const file of [script, styles]) {
    expect(file.headers()['cache-control']).toBe(
      'public, max-age=31536000, immutable',
    );
  }
});

// The preview server sets its own header on the main page. A rule of vercel.json that covers too
// much only shows on the icon.
for (const path of ['/', '/favicon.svg']) {
  test(`the browser does not keep ${path}, which has no hash`, async ({
    request,
  }) => {
    const response = await request.get(path);

    expect(response.ok()).toBe(true);
    expect(response.headers()['cache-control'] ?? '').not.toMatch(
      /immutable|max-age=[1-9]/,
    );
  });
}
