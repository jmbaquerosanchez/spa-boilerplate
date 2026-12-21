import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://localhost:4173';
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  // By default it is half of the cores, and that many Chromes can fill the memory of the machine.
  workers: isCI ? 1 : 2,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    // The full Chrome, not the reduced build that Playwright uses without a window.
    channel: 'chromium',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        // Playwright hides the scrollbars by default, and one of the tests is about them.
        launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] },
      },
    },
    {
      name: 'mobile',
      // Setting: 320 pixels is the narrowest width the app supports.
      use: { ...devices['Pixel 7'], viewport: { width: 320, height: 640 } },
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --strictPort',
    url: baseURL,
  },
});
