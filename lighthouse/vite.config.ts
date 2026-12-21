import { getResponse } from 'msw';
import { mergeConfig, type Plugin } from 'vite';
import { handlers } from '../src/test/handlers';
import viteConfig from '../vite.config';

/** The hosts of the API and of the images, which Lighthouse gets from here instead. */
const api = 'pokeapi.co';
const images = 'raw.githubusercontent.com';

/**
 * Builds and serves the app for Lighthouse like in production, but with the fixed responses of the
 * tests instead of the API, so that a failure of the API does not block a PR.
 */
export default mergeConfig(viteConfig, {
  define: {
    'import.meta.env.VITE_API_URL': JSON.stringify(`/fixed/${api}/api/v2`),
  },
  // Apart from dist, so that `npm run preview` never serves this build.
  build: { outDir: '.lighthouseci/dist' },
  plugins: [fixedImages(), fixedResponses()],
});

/** The code builds the URL of some images itself, without reading it from a response. */
function fixedImages(): Plugin {
  return {
    name: 'fixed-images',
    renderChunk: (code) =>
      code.replaceAll(`https://${images}/`, `/fixed/${images}/`),
  };
}

/** Answers `/fixed/<host>/<path>` with the fixed response of `https://<host>/<path>`. */
function fixedResponses(): Plugin {
  return {
    name: 'fixed-responses',
    configurePreviewServer({ middlewares }) {
      middlewares.use('/fixed', (req, res, next) => {
        const url = `https:/${req.url ?? ''}`;

        getResponse(handlers, new Request(url))
          .then(async (response) => {
            if (!response) throw new Error(`${url} has no fixed response`);
            const type = response.headers.get('Content-Type') ?? '';
            res.statusCode = response.status;
            res.setHeader('Content-Type', type);
            if (!type.startsWith('application/json')) {
              res.end(Buffer.from(await response.arrayBuffer()));
              return;
            }
            // The images in the responses also come from here, not from the network.
            const body = await response.text();
            res.end(
              body.replaceAll(
                `https://${images}/`,
                `http://${req.headers.host ?? ''}/fixed/${images}/`,
              ),
            );
          })
          .catch(next);
      });
    },
  };
}
