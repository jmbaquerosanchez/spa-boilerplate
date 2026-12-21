import { chromium } from '@playwright/test';

/** Setting: the views to audit. To add one, add its path. */
export const paths = ['/', '/pokemon/pikachu'];

const origin = 'http://localhost:4173';

/**
 * @param {'desktop' | 'mobile'} profile
 * @param {'error' | 'warn'} level Only `error` makes the command fail.
 */
export function lighthouseConfig(profile, level) {
  /** @param {number} minScore */
  const atLeast = (minScore) => [
    level,
    { minScore, aggregationMethod: 'median' },
  ];

  return {
    ci: {
      collect: {
        url: paths.map((path) => origin + path),
        numberOfRuns: 3,
        startServerCommand:
          'vite preview --strictPort --config lighthouse/vite.config.ts',
        startServerReadyPattern: 'Local',
        // The one of the browser tests, so that the scores do not depend on the Chrome that each
        // machine has installed.
        chromePath: chromium.executablePath(),
        settings: {
          // Without a preset, Lighthouse measures as a mobile.
          ...(profile === 'desktop' && { preset: 'desktop' }),
          chromeFlags: [
            // Ubuntu blocks the sandbox of this Chrome in CI. Playwright also starts it without it.
            '--no-sandbox',
            // Under WSL, Lighthouse gives Chrome a Windows path for its profile, and Chrome creates
            // it as a folder of the repo.
            '--user-data-dir=.lighthouseci/chrome',
          ].join(' '),
          // The three runs share that profile. By default Lighthouse keeps localStorage, so the
          // second one would not be a first visit.
          clearStorageTypes: ['all'],
        },
      },
      assert: {
        includePassedAssertions: true,
        // Setting: the lowest scores, out of 1.
        assertions: {
          'categories:performance': atLeast(0.95),
          'categories:accessibility': atLeast(1),
          'categories:best-practices': atLeast(1),
          'categories:seo': atLeast(1),
        },
      },
      upload: {
        target: 'filesystem',
        outputDir: `lighthouse-report/${profile}`,
        // Without the date in the name, only the report of the median run is kept.
        reportFilenamePattern: 'view-%%PATHNAME%%.%%EXTENSION%%',
      },
    },
  };
}
