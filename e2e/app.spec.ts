import { once } from 'node:events';
import { createServer, type AddressInfo } from 'node:net';
import AxeBuilder from '@axe-core/playwright';
import { delay, http, HttpResponse, type RequestHandler } from 'msw';
import type { Page } from '@playwright/test';
import {
  apiUrl,
  pokemonListRequest,
  pokemonListUrl,
  pokemonUrl,
} from '../src/test/handlers';
import { expect, test } from './fixtures';
import { horizontalOverflow } from './horizontalOverflow';

const wcag22aa = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

interface View {
  name: string;
  path: string;
  heading: string;
  content: string;
  responses?: RequestHandler[];
  /** Whether an error is written to the console on purpose. */
  logsError?: boolean;
  /** What Chrome writes to the console on its own. */
  consoleMessages?: string[];
}

const views: View[] = [
  {
    name: 'the list',
    path: '/',
    heading: 'The first 151 Pokémon',
    content: 'Pikachu',
  },
  {
    name: 'the list when the API fails',
    path: '/',
    heading: 'The first 151 Pokémon',
    content: 'Something went wrong. Please try again later.',
    logsError: true,
    responses: [
      http.get(pokemonListRequest, () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    ],
  },
  {
    name: 'a Pokémon',
    path: '/pokemon/pikachu',
    heading: 'Pikachu',
    content: 'Electric',
  },
  {
    name: 'a Pokémon with two types',
    path: '/pokemon/mr-mime',
    heading: 'Mr-mime',
    content: 'Psychic, Fairy',
  },
  {
    name: 'a Pokémon when the API fails',
    path: '/pokemon/pikachu',
    heading: 'Pokémon',
    content: 'Something went wrong. Please try again later.',
    logsError: true,
    responses: [
      http.get(pokemonUrl('pikachu'), () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    ],
  },
  {
    name: 'a Pokémon that does not exist',
    path: '/pokemon/missingno',
    heading: 'Not found',
    content: 'See the list of Pokémon',
    // The answer of the API. The app does not log it, because it is not an error.
    consoleMessages: [
      'error: Failed to load resource: the server responded with a status of 404 (Not Found)',
    ],
  },
  {
    name: 'a page that does not exist',
    path: '/does/not/exist',
    heading: 'Not found',
    content: 'See the list of Pokémon',
  },
];

for (const view of views) {
  const {
    name,
    heading,
    content,
    responses = [],
    logsError = false,
    consoleMessages = [],
  } = view;

  test.describe(name, () => {
    test.use({ cleanConsole: !logsError, expectedConsole: consoleMessages });

    test.beforeEach(({ network }) => {
      network.use(...responses);
    });

    test('opens directly by its URL, without violations of WCAG 2.2 AA', async ({
      page,
    }) => {
      await open(page, view);
      await expect(
        page.getByRole('heading', { level: 1, name: heading }),
      ).toBeAttached();
      await expect(page.getByText(content, { exact: true })).toBeVisible();

      const { violations } = await new AxeBuilder({ page })
        .withTags(wcag22aa)
        .analyze();

      expect(violations).toEqual([]);
    });

    test('does not scroll sideways', async ({ page }) => {
      await open(page, view);
      await expect(page.getByText(content, { exact: true })).toBeVisible();

      expect(await horizontalOverflow(page)).toBe(0);
    });

    test('nothing moves while it loads, with slow responses and images', async ({
      page,
      network,
    }) => {
      // Without a response of its own, each request goes on to its fixed one.
      network.use(
        http.get('*', async () => {
          await delay(300);
        }),
      );
      await open(page, view);
      await expect(page.getByText(content, { exact: true })).toBeVisible();
      await imagesOnScreen(page);
      // The far images are not requested until here, so they arrive in front of the user.
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
      });
      await imagesOnScreen(page);

      expect(await layoutShifts(page)).toEqual([]);
    });
  });
}

test('a Pokémon that is loading has no violations of WCAG 2.2 AA', async ({
  page,
  network,
}) => {
  network.use(http.get(pokemonUrl('pikachu'), () => delay('infinite')));
  await page.goto('/pokemon/pikachu');
  await expect(page.getByRole('progressbar')).toBeVisible();

  const { violations } = await new AxeBuilder({ page })
    .withTags(wcag22aa)
    .analyze();

  expect(violations).toEqual([]);
});

test('the measure of the layout shifts notices when something moves', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('listitem').first()).toBeVisible();

  await page.evaluate(() => {
    document.body.style.paddingBlockStart = '100px';
  });

  await expect.poll(() => layoutShifts(page)).not.toEqual([]);
});

test('the measure of the horizontal overflow notices an element 10 pixels wider than the page', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('listitem').first()).toBeVisible();

  // Less than the space of the scrollbar, always reserved on the desktop, which comparing the width of the page with that of the window would miss.
  await page.evaluate(() => {
    const wide = document.createElement('div');
    wide.style.width = `${String(document.documentElement.scrollWidth + 10)}px`;
    wide.style.height = '1px';
    document.body.append(wide);
  });

  expect(await horizontalOverflow(page)).toBe(10);
});

test('the keyboard reaches the links, shows the focus and navigates without reloading the document', async ({
  page,
}) => {
  await page.goto('/does/not/exist');
  let reloads = 0;
  page.on('domcontentloaded', () => (reloads += 1));

  await page.keyboard.press('Tab');
  const title = page.getByRole('link', { name: 'spa-boilerplate' });
  await expect(title).toBeFocused();
  await expect(title).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'The first 151 Pokémon',
  );
  expect(reloads).toBe(0);
});

test('the content does not move sideways when the scrollbar appears', async ({
  page,
}) => {
  await page.goto('/');
  const title = page.getByRole('link', { name: 'spa-boilerplate' });
  const before = await title.boundingBox();

  await page.evaluate(() => {
    document.body.style.minHeight = '300vh';
  });

  expect(await title.boundingBox()).toEqual(before);
});

test('the connection with the API opens before the JavaScript runs, and the request for the list uses it', async ({
  playwright,
  baseURL,
}) => {
  // In the place of the API, a server that only counts its connections.
  let connections = 0;
  const api = createServer(() => (connections += 1)).listen(0, '127.0.0.1');
  await once(api, 'listening');
  const { port } = api.address() as AddressInfo;
  // Chrome does not connect in advance in the incognito profiles of the other tests.
  const context = await playwright.chromium.launchPersistentContext('', {
    args: [
      `--host-resolver-rules=MAP ${new URL(apiUrl).hostname}:443 127.0.0.1:${String(port)}`,
    ],
  });
  const page = await context.newPage();
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  let runScript!: () => void;
  const scriptHeld = new Promise<void>((resolve) => {
    runScript = resolve;
  });
  await page.route('**/*.js', async (route) => {
    await scriptHeld;
    await route.continue();
  });

  await page.goto(baseURL ?? '', { waitUntil: 'commit' });
  await expect.poll(() => connections).toBe(1);
  expect(requests).not.toContain(pokemonListUrl);

  runScript();
  await expect.poll(() => requests).toContain(pokemonListUrl);
  // Time for another connection, if the request could not use the open one.
  await page.waitForTimeout(500);
  expect(connections).toBe(1);

  await context.close();
  api.close();
});

async function open(page: Page, { path }: View) {
  await page.goto(path);
}

/** Waits until the images that are on the screen have loaded. */
async function imagesOnScreen(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.images]
          .filter((image) => {
            const { top, bottom } = image.getBoundingClientRect();
            return bottom > 0 && top < window.innerHeight;
          })
          .every(({ complete }) => complete),
      ),
    )
    .toBe(true);
}

/** The layout shifts since the page was opened, with how much each one moved. */
function layoutShifts(page: Page) {
  return page.evaluate(() => {
    const observer = new PerformanceObserver(() => undefined);
    observer.observe({ type: 'layout-shift', buffered: true });
    return observer.takeRecords().map((entry) => entry.toJSON() as unknown);
  });
}
