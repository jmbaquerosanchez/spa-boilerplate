import js from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const outsideData = 'Only the data layer reaches the network and the storage.';

/**
 * Setting: the libraries that the project does without. The rule marks the restriction more than
 * it guarantees it: a CSS framework like Tailwind is not imported, so it gets through.
 */
const forbiddenLibraries = [
  {
    group: ['styled-components', '@emotion/*'],
    message: 'The styles go in CSS Modules.',
  },
];

export default defineConfig([
  globalIgnores([
    'dist',
    'playwright-report',
    'test-results',
    '.lighthouseci',
    '.agents',
    '.claude',
  ]),
  {
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.strict],
  },

  // The layers, explained in the README: what each one may import.
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { project: 'tsconfig.app.json' } },
      'boundaries/elements': ['domain', 'data', 'ui', 'test'].map((type) => ({
        type,
        pattern: `src/${type}`,
        partialMatch: false,
      })),
      'boundaries/files': [
        { category: 'entry', pattern: 'src/main.tsx' },
        { category: 'test', pattern: 'src/**/*.test.{ts,tsx}' },
        { category: 'data-hook', pattern: 'src/data/**/use*.ts' },
      ],
    },
    rules: {
      'boundaries/no-unknown-files': 'error',
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          checkAllOrigins: true,
          checkUnknownLocals: true,
          policies: [
            {
              from: { element: { type: 'data' } },
              allow: { to: { element: { type: 'domain' } } },
            },
            {
              from: { element: { type: 'ui' } },
              allow: {
                to: [
                  { element: { type: 'domain' } },
                  {
                    element: { type: 'data' },
                    file: { categories: 'data-hook' },
                  },
                ],
              },
            },
            {
              from: [
                { element: { types: ['data', 'ui', 'test'] } },
                { file: { categories: ['entry', 'test'] } },
              ],
              allow: { to: { module: { origin: ['external', 'core'] } } },
            },
            {
              from: { file: { categories: 'entry' } },
              allow: { to: { element: { type: 'ui' } } },
            },
            {
              from: { file: { categories: 'test' } },
              allow: { to: { element: { type: 'test' } } },
            },
            {
              from: { element: { type: 'test' } },
              allow: { to: { element: { type: 'ui' } } },
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/{domain,ui}/**/*.{ts,tsx}'],
    // Without declaring them, the rule does not look inside window.fetch or self.fetch.
    languageOptions: { globals: { window: 'readonly', self: 'readonly' } },
    rules: {
      'no-restricted-globals': [
        'error',
        {
          checkGlobalObject: true,
          globalObjects: ['window', 'self'],
          globals: [
            'fetch',
            'XMLHttpRequest',
            'localStorage',
            'sessionStorage',
            'indexedDB',
          ].map((name) => ({ name, message: outsideData })),
        },
      ],
    },
  },

  // Code conventions: the ones a linter cannot check are in docs/conventions.md.
  {
    files: ['src/**/*.{ts,tsx}', 'e2e/**/*.ts'],
    rules: {
      'no-restricted-exports': [
        'error',
        {
          restrictDefaultExports: {
            direct: true,
            named: true,
            defaultFrom: true,
            namedFrom: true,
            namespaceFrom: true,
          },
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'vitest', importNames: ['it'], message: 'Use test.' },
          ],
          patterns: forbiddenLibraries,
        },
      ],
    },
  },
  {
    files: ['src/**/index.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Program',
          message: 'Import each file by its path, without an index.',
        },
      ],
    },
  },
  {
    files: ['src/{domain,data,ui}/**/*.{ts,tsx}'],
    ignores: ['src/data/logError.ts', '**/*.test.{ts,tsx}'],
    rules: { 'no-console': 'error' },
  },
]);
