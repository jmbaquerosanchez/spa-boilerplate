import type { Locator } from '@playwright/test';
import { expect, test } from './fixtures';

test('the artwork is next to the facts on desktop and above them on a mobile', async ({
  page,
  isMobile,
}) => {
  await page.goto('/pokemon/pikachu');
  const artwork = await box(page.getByRole('presentation'));
  const facts = await box(page.getByRole('definition').first());

  if (isMobile) {
    expect(artwork.y + artwork.height).toBeLessThanOrEqual(facts.y);
  } else {
    expect(artwork.x + artwork.width).toBeLessThanOrEqual(facts.x);
  }
});

test('jumping in the history from one Pokémon to another shows the other one', async ({
  page,
}) => {
  await page.goto('/pokemon/mr-mime');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText('Mr-mime');
  await page.getByRole('link', { name: 'spa-boilerplate' }).click();
  await page.getByRole('link', { name: /^Pikachu/ }).click();
  await expect(heading).toHaveText('Pikachu');

  // Over the list, so the view of a Pokémon does not close in between.
  await page.evaluate(() => {
    history.go(-2);
  });

  await expect(heading).toHaveText('Mr-mime');
  await expect(heading).toBeFocused();
  await expect(page.getByText('Psychic, Fairy')).toBeVisible();
});

async function box(element: Locator) {
  const found = await element.boundingBox();
  if (!found) throw new Error('The element is not visible');
  return found;
}
