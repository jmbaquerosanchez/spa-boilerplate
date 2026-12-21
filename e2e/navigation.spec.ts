import type { Page } from '@playwright/test';
import { delay, http } from 'msw';
import { pokemonUrl } from '../src/test/handlers';
import { expect, test } from './fixtures';

test.describe('changing view', () => {
  test('the new view is seen from the top, also when going back and forward', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('listitem')).toHaveCount(151);
    await scrollToTheEnd(page);
    await page.getByRole('link', { name: /^Pikachu/ }).click();
    await expectFromTheTop(page, 'Pikachu');

    await page.goBack();
    await expectFromTheTop(page, 'The first 151 Pokémon');

    await scrollToTheEnd(page);
    await page.goForward();
    await expectFromTheTop(page, 'Pikachu');
  });
});

test.describe('navigation indicator', () => {
  test('is shown in each navigation, also when going back and forward', async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto('/');
    await expect(page.getByRole('listitem')).toHaveCount(151);
    await page.getByRole('link', { name: /^Pikachu/ }).click();
    await expect(pokemonHeading(page)).toBeVisible();
    await expect(indicator(page)).toBeHidden();
    // From here on, time only passes when the test says so.
    await page.clock.pauseAt(Date.now() + 60_000);

    await page.goBack();
    await expect(indicator(page)).toBeVisible();
    await page.clock.runFor(300);
    await expect(indicator(page)).toBeHidden();

    await page.goForward();
    await expect(indicator(page)).toBeVisible();
    await page.clock.runFor(300);
    await expect(indicator(page)).toBeHidden();
  });

  test('going back and forward at once, it is shown until 300 ms after the last navigation', async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto('/');
    await page.getByRole('link', { name: /^Pikachu/ }).click();
    await expect(pokemonHeading(page)).toBeVisible();
    await expect(indicator(page)).toBeHidden();
    await page.clock.pauseAt(Date.now() + 60_000);

    await page.goBack();
    await expect(page.getByRole('listitem')).toHaveCount(151);
    await page.clock.runFor(200);
    await page.goForward();
    await expect(pokemonHeading(page)).toBeVisible();

    await page.clock.runFor(299);
    await expect(indicator(page)).toBeVisible();
    await page.clock.runFor(1);
    await expect(indicator(page)).toBeHidden();
  });

  test('is in the top right corner, and nothing moves when it goes away', async ({
    page,
    network,
  }) => {
    let answer!: () => void;
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    // Without a response of its own, the request goes on to its fixed one.
    network.use(http.get(pokemonUrl('pikachu'), () => answered));
    // Its animation changes its size.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/pokemon/pikachu');
    await expect(indicator(page)).toBeVisible();
    const header = page.getByRole('banner');
    const title = page.getByRole('link', { name: 'spa-boilerplate' });
    const before = {
      header: await header.boundingBox(),
      title: await title.boundingBox(),
    };
    const box = await indicator(page).boundingBox();
    expect(box && box.x + box.width).toBe(
      before.header && before.header.x + before.header.width,
    );

    answer();
    await expect(pokemonHeading(page)).toBeVisible();
    await expect(indicator(page)).toBeHidden();

    expect(await header.boundingBox()).toEqual(before.header);
    expect(await title.boundingBox()).toEqual(before.title);
  });

  test('is animated, unless the user has asked for less motion', async ({
    page,
    network,
  }) => {
    network.use(http.get(pokemonUrl('pikachu'), () => delay('infinite')));
    await page.goto('/pokemon/pikachu');
    await expect(indicator(page)).toBeVisible();
    const animations = () =>
      page.evaluate(() => document.getAnimations().length);
    expect(await animations()).toBeGreaterThan(0);

    await page.emulateMedia({ reducedMotion: 'reduce' });

    await expect.poll(animations).toBe(0);
    await expect(indicator(page)).toBeVisible();
  });
});

function indicator(page: Page) {
  return page
    .getByRole('banner')
    .getByRole('progressbar', { name: 'Loading', exact: true });
}

function pokemonHeading(page: Page) {
  return page.getByRole('heading', { level: 1, name: 'Pikachu' });
}

async function scrollToTheEnd(page: Page) {
  const scrolled = await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
    return window.scrollY;
  });
  expect(scrolled).toBeGreaterThan(0);
}

async function expectFromTheTop(page: Page, heading: string) {
  const title = page.getByRole('heading', { level: 1, name: heading });
  await expect(title).toBeFocused();
  // Time for Chrome to move the page on its own, as it does when going back.
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
}
