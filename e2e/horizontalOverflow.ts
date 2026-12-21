import type { Page } from '@playwright/test';

/** How many pixels the page goes beyond the width of the screen. */
export async function horizontalOverflow(page: Page) {
  const screenWidth = page.viewportSize()?.width ?? 0;
  const { scrolled, shownWidth } = await page.evaluate(() => {
    window.scrollTo({ left: document.documentElement.scrollWidth });
    return { scrolled: window.scrollX, shownWidth: window.innerWidth };
  });
  // A mobile Chrome does not scroll sideways: it widens the page until what overflows fits in it.
  return scrolled + shownWidth - screenWidth;
}
