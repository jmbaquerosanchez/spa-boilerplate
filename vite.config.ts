import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import vercel from './vercel.json' with { type: 'json' };

export default defineConfig({
  plugins: [react(), previewAsVercel()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    restoreMocks: true,
    unstubEnvs: true,
  },
});

/** Makes `vite preview` follow vercel.json, so that the browser tests check what is deployed. */
function previewAsVercel(): Plugin {
  // Vercel has its own syntax for a source. The ones in vercel.json are also regular expressions.
  const matches = (source: string, url = '/') =>
    new RegExp(`^${source}$`).test(url.replace(/\?.*/, ''));

  return {
    name: 'preview-as-vercel',
    // As a single-page app, Vite would return the main page on any URL without reading the rewrites.
    config: (_, { isPreview }) => (isPreview ? { appType: 'mpa' } : {}),
    configurePreviewServer({ middlewares }) {
      middlewares.use((req, res, next) => {
        for (const { source, headers } of vercel.headers) {
          if (!matches(source, req.url)) continue;
          for (const { key, value } of headers) res.setHeader(key, value);
        }
        next();
      });

      // What is returned runs after looking for the file: as in Vercel, files win over rewrites.
      return () => {
        middlewares.use((req, _res, next) => {
          const rewrite = vercel.rewrites.find(({ source }) =>
            matches(source, req.url),
          );
          if (rewrite) req.url = rewrite.destination;
          next();
        });
      };
    },
  };
}
