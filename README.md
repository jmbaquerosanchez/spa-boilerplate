# spa-boilerplate

A starting point for a single-page app in React that reads from a public API. It comes with the tools, the architecture and the checks already in place: strict TypeScript, layers that the linter enforces, a cache with expiry, tests at three levels that never reach the network, WCAG 2.2 AA checked in a real browser, performance budgets in CI and a deployment on Vercel with a content security policy.

The example app lists the first 151 Pokémon from [PokeAPI](https://pokeapi.co/) and shows the details of each one. It is there to show every piece working, and it is meant to be replaced.

## Starting a project

1. **Create the repository from the template**, clone it and install the dependencies. The version of Node is the one in [.nvmrc](.nvmrc), which both nvm and fnm read:

   ```sh
   gh repo create <name> --template jmbaquerosanchez/spa-boilerplate --private --clone
   cd <name>
   nvm use # or fnm use, depending on your version manager
   npm ci
   ```

2. **Configure the repository on GitHub** with [scripts/setup-repo.sh](scripts/setup-repo.sh). It needs the [GitHub CLI](https://cli.github.com/) logged in, and it can run again at any time:

   ```sh
   scripts/setup-repo.sh
   ```

   It allows only squash merges, with the title of the PR as the subject of the commit and the messages of the branch as its body, deletes the branch on merge, and protects `main`: it only advances through a PR that is up to date with it and has passed CI. On the free plan, GitHub does not protect the branches of a private repository: the script says so, applies the rest, and has to run again once the repository is public.

3. **Rename the app.** `git grep -n spa-boilerplate` finds its name: in `package.json`, `index.html`, the header, the suffix of the page titles and the prefix of the cache.

4. **Review each [setting](#settings)**: `git grep -n 'Setting:'` finds them in the code, and the table lists them all.

5. **Connect Vercel by hand**: import the repository in Vercel, which detects Vite. [vercel.json](vercel.json) already has the routes, the headers and the cache of the files. From then on, each PR gets a preview deployment.

6. **Replace the example** with your own views, following [Replacing the example](#replacing-the-example).

## What it brings

### Tools

| Tool | What for |
|---|---|
| React 19, React Router and TypeScript 6 | The interface, the routes with clean URLs, and the types. TypeScript 6 and not 7, because typescript-eslint does not support 7 yet |
| Vite | The development server and the build |
| [Valibot](https://valibot.dev/) | Validating what arrives from the API and what is read from the cache. It weighs a fraction of Zod |
| CSS Modules | The styles of each component, without clashing names. Vite brings them |
| Vitest, Testing Library and MSW | The module and view tests. MSW answers at the HTTP boundary, so the tests also go through the request |
| Playwright and axe | The tests in Chrome, and WCAG 2.2 AA |
| ESLint 9, Stylelint and Prettier | The code, the CSS and the format. ESLint 9 and not 10, because eslint-plugin-jsx-a11y does not support 10 yet |
| husky, lint-staged and commitlint | The checks of each commit, and its message in [Conventional Commits](https://www.conventionalcommits.org/) |
| size-limit and Lighthouse CI | The performance budgets, in each PR |
| GitHub Actions and Dependabot | CI in each PR, and the updates of the dependencies, once a week and grouped |
| Vercel | The deployment, with the content security policy of [vercel.json](vercel.json) |

### Layers

The code is split into three layers, and the dependencies go one way only. ESLint enforces the table ([eslint.config.js](eslint.config.js)), and it does not let `fetch` or the storage of the browser be used outside `data` either, because skipping the layer does not always go through an import.

| Layer | Responsibility | May import from |
|---|---|---|
| [`src/domain`](src/domain/) | The types and the pure rules, like when some data expire | Nothing, not even libraries |
| [`src/data`](src/data/) | Requesting the data from the API, validating them, turning them into the types of `domain` and keeping them in the cache | `domain` |
| [`src/ui`](src/ui/) | Views, components, hooks and contexts | `domain`; and from `data`, only the hooks (`use*.ts`) |

The pieces that a new project keeps:

- **[`askApi`](src/data/api.ts)** requests a path of the API at the address of `VITE_API_URL`, and an error status is an `ApiError` that carries it. **`validate`** and **`validItems`** check what arrives against a Valibot schema: an item that is not valid is logged and left out, and the others are kept.
- **[`useCachedRequest`](src/data/useCachedRequest.ts)** gives a view its data, from the cache if they are there when it opens, and otherwise from the API. It receives how to read from the cache and how to request, so each resource has a hook of a few lines on top of it. It cancels the request when the view closes, and logs the error.
- **A single `status`.** A data hook returns `loading`, `error` or `success`, and the data only with `success` ([result.ts](src/data/result.ts)). TypeScript does not let anyone read them too early.
- **[The cache](src/data/cache.ts)** keeps each resource in `localStorage` for a day, with the moment it was requested and the version of its format. What is read from it is validated too, and an entry that is not valid counts as missing. If there is no space, it deletes its own entries that are no longer useful, and if it still does not fit, the app works the same, with more requests. `localStorage` is read synchronously, so with the data in the cache the view has them on its first render.
- **[`logError`](src/data/logError.ts)** is the only place that writes to the console. A view that receives `error` only shows a sentence.
- **Two contexts**: [NavigationContext](src/ui/contexts/NavigationContext.tsx) knows whether a navigation is under way or a view is waiting for its data, which the indicator of the header shows; [ViewFocusContext](src/ui/contexts/ViewFocusContext.tsx) moves the focus to the heading of each new view, also when it has to wait for its data.
- **[ViewHeading](src/ui/components/ViewHeading/ViewHeading.tsx)** is the heading of every view, which gives the page its title and receives the focus. **[NotFoundView](src/ui/views/NotFoundView/NotFoundView.tsx)** and **[ErrorMessage](src/ui/components/ErrorMessage/ErrorMessage.tsx)** cover a route that does not exist and a request that fails.
- **Each path mounts its view anew** ([App.tsx](src/ui/App.tsx)), so a view whose path only changes its parameters starts over with its data. The `key` of `<Routes>` does it, and it has two limits:
  - **Nested routes**: the layout that they share would also start over, and lose its state. There, move the `key` to the component that asks for the data.
  - **The query string**: the `key` only looks at the path. A component whose data depend on `?page=2` needs a `key` of its own with that value.

### Quality criteria

| Criterion | What checks it |
|---|---|
| Strict TypeScript, without `any` or `@ts-ignore` | `strict` and stricter checks, like `noUncheckedIndexedAccess` ([tsconfig.base.json](tsconfig.base.json)), and the `strictTypeChecked` rules of typescript-eslint |
| Linters with zero warnings, and a formatter | ESLint and Stylelint fail on a single warning, and Prettier. On each commit and in CI |
| The layers | [eslint.config.js](eslint.config.js), with eslint-plugin-boundaries |
| Styles in CSS Modules, with variables for colours, spacings and typography | The `forbiddenLibraries` of [eslint.config.js](eslint.config.js), which leave out CSS-in-JS, and Stylelint, which only accepts those values from the variables of [global.css](src/ui/global.css) |
| A clean console | Every test fails if something writes to the console, both in Vitest and in Chrome. An error of the app is logged, with its message and its trace |
| Responsive | The browser tests run at desktop size and at 320 pixels wide, and each view is checked for sideways scrolling |
| Nothing moves while the page loads | A browser test measures the layout shifts of each view, with the responses and the images delayed on purpose |
| WCAG 2.2 AA | eslint-plugin-jsx-a11y, and axe in Chrome on each view and each state, at both sizes. Tests for the keyboard, the visible focus, and the title and the focus that change with the view |
| Performance budgets | size-limit and Lighthouse CI, in each PR: [Performance](#performance) |
| Every view has a test | [views.test.ts](src/ui/views/views.test.ts) fails if one lacks it |
| The content security policy | [e2e/vercel.spec.ts](e2e/vercel.spec.ts), against the headers of [vercel.json](vercel.json) |
| Conventional Commits | commitlint, on each commit and on the title of each PR |
| The version of Node | [.nvmrc](.nvmrc) and `engines`, and [.npmrc](.npmrc) makes `npm ci` refuse another one |

**The only exception to the clean console** is the line that Chrome writes on its own for a response with an error status, which no code can prevent. In the example, PokeAPI answers with a 404 to a Pokémon that does not exist: the app shows «Not found» and does not log an error, but Chrome writes the 404. The browser test of that view expects that exact message ([e2e/fixtures.ts](e2e/fixtures.ts)), and any other one still fails it.

### Tests

Each behaviour is tested at the cheapest of the three seams that can observe it:

| Seam | Tools | What is tested there | Where |
|---|---|---|---|
| Module | Vitest and MSW | The logic without React: validating and converting the data of the API, the cache with the clock under control, and the rules of `domain` | `src/**/*.test.ts`, next to their module |
| View | Vitest, Testing Library and MSW | What the user sees and does on a route, mounted with its router and its contexts in a simulated browser. The components and the hooks are tested through it | `src/**/*.test.tsx`, next to their view |
| Browser | Playwright in Chrome, with axe | What only a real browser and the production build show: that navigating does not reload, that each URL opens directly, the clean console with the content security policy, the keyboard, the layout shifts and WCAG 2.2 AA | `e2e/*.spec.ts` |

- **No test reaches the network.** The fixed responses of the API, in [src/test/pokeapi](src/test/pokeapi/), are real ones trimmed to the fields that the app uses, and the three seams and Lighthouse share them ([handlers.ts](src/test/handlers.ts)).
- **A test fails if it makes a request without a fixed response or if something writes to the console**, even if nobody checks it on purpose ([src/test/setup.ts](src/test/setup.ts) and [e2e/fixtures.ts](e2e/fixtures.ts)). It is checked at the end of each test, because the app catches the errors of its requests and one thrown inside the test would go unnoticed. A few tests prove that both guards work: they show up with ✘ in the output and count as passed, because they have to fail.
- **The browser tests run at two sizes**, desktop and 320 pixels wide.
- **axe goes through every view and state** in [e2e/app.spec.ts](e2e/app.spec.ts): adding a view to its table checks that it opens by its URL without violations, does not scroll sideways and does not move while it loads.

What goes at each seam, and how tests are named, is in [docs/conventions.md](docs/conventions.md#tests).

### CI and deployment

- **[ci.yml](.github/workflows/ci.yml)** runs in each PR the same sequence as [Before pushing](#before-pushing), and Lighthouse in a job apart, because it takes long and its scores depend on the machine. Its scores show up in the summary of the job, and the full report can be downloaded from there.
- **[pr-title.yml](.github/workflows/pr-title.yml)** checks that the title of the PR follows Conventional Commits, because with squash it is the subject of the commit on `main`. It is apart, so that editing the title does not run the tests again.
- **Dependabot** ([dependabot.yml](.github/dependabot.yml)) opens one PR a week for npm and another for GitHub Actions, with their titles in the format that CI checks. It leaves out the majors of ESLint and TypeScript that the rest of the tools do not support yet.
- **Vercel** serves the files with the content security policy, the rule of the routes and the cache of [vercel.json](vercel.json). `npm run preview` reads them from there too ([vite.config.ts](vite.config.ts)), so the browser tests check what is deployed. In development they do not apply, because Vite needs to inject code to reload the changes.
- **The content security policy** only allows scripts and styles of the app itself, requests to the API and images from their host. Adding a host means adding it to `connect-src` or `img-src` in [vercel.json](vercel.json).

### Performance

The budgets are checked in each PR, not with a review at the end. A limit is only relaxed with its why in the PR.

| Budget | Limit | Tool |
|---|---|---|
| JavaScript in production, with gzip | 130 kB, the ceiling for the finished app: the example takes 85 | size-limit |
| Performance on desktop, in each audited view | 0.95 or more | Lighthouse CI |
| Accessibility, best practices and SEO, in each audited view | 1 | Lighthouse CI |
| Layout shifts when opening each view | 0 | Playwright |

Lighthouse measures each view three times on desktop and three on a mobile, and keeps the median. It uses the fixed responses of the tests ([lighthouse/vite.config.ts](lighthouse/vite.config.ts)), so that a failure of the API does not block a PR, and its fixed images weigh as much as the real ones. On a mobile it only informs, because without server rendering the first load is penalized there. Its scores depend on the machine: the ones that count are those of CI, which can be well above those of a slow laptop.

What the example already does for it: the connection with the API opens while the JavaScript arrives (a `preconnect` in [index.html](index.html)), only the images of the first screen are requested at once and the others when the user gets close, and each image and the indicator have their place reserved before they arrive.

## Scripts

| What it does | Command |
|---|---|
| Development server, at <http://localhost:5173> | `npm run dev` |
| Production build, served at <http://localhost:4173> with the headers of Vercel | `npm run build && npm run preview` |
| Module and view tests | `npm test` |
| Browser tests. They build the app and serve it, so it does not have to be running | `npm run test:e2e` |
| ESLint and Stylelint | `npm run lint` |
| Types | `npm run typecheck` |
| Format (`npm run format` fixes it) | `npm run format:check` |
| Size of the JavaScript, after `npm run build` | `npm run size` |
| Lighthouse | `npm run lighthouse` |

- The browser tests and Lighthouse need Chrome, installed once with `npx playwright install chromium`.
- A single file: `npm test -- src/ui/App.test.tsx` or `npm run test:e2e -- e2e/app.spec.ts`.
- On each commit, ESLint, Stylelint and Prettier fix the files that go in it, and the commit is rejected if a warning is left or if its message does not follow Conventional Commits. The hooks are installed by `npm ci`.
- The data are requested from `VITE_API_URL`, whose value is in [.env](.env). An environment variable with the same name replaces it, also in Vercel. **`.env` only holds public values**: Vite sends to the browser every variable whose name starts with `VITE_`.

### Before pushing

The same sequence that CI runs, in the same order:

```sh
npm run format:check && npm run lint && npm run typecheck && npm test && npm run build && npm run size && npm run test:e2e
```

And `npm run lighthouse` when a change touches what a view loads when it opens.

## Settings

Each value that a new project may want to change carries `Setting:` in a comment. The ones that live in a JSON file, which does not admit comments, or in `.nvmrc` are only in this list.

| Setting | Where | Default |
|---|---|---|
| Budget of JavaScript, with gzip | [.size-limit.js](.size-limit.js) | 130 kB: the ceiling for the finished app, not a limit fitted to the example |
| Lowest Lighthouse scores | [lighthouse/config.js](lighthouse/config.js) | Performance 0.95, and 1 for the rest |
| What Lighthouse does when a score is not met | [lighthouse/desktop.js](lighthouse/desktop.js) and [lighthouse/mobile.js](lighthouse/mobile.js) | On desktop it fails; on a mobile it only warns |
| Views that Lighthouse audits | [lighthouse/config.js](lighthouse/config.js) | The list and one Pokémon |
| How long the data are kept | [src/domain/expiration.ts](src/domain/expiration.ts) | A day |
| Prefix of the keys of the cache | [src/data/cache.ts](src/data/cache.ts) | `spa-boilerplate:` |
| Shortest time of the navigation indicator | [NavigationContext.tsx](src/ui/contexts/NavigationContext.tsx) | 300 ms, so that a change with the data in the cache is noticed |
| Images requested without waiting | [PokemonListView.tsx](src/ui/views/PokemonListView/PokemonListView.tsx) | Those that fit on the first desktop screen |
| Narrowest width | The `mobile` project of [playwright.config.ts](playwright.config.ts) | 320 pixels |
| Node | [.nvmrc](.nvmrc) and `engines` in [package.json](package.json) (only listed here) | 26 |
| Address of the API | [.env](.env), `apiUrl` in [handlers.ts](src/test/handlers.ts) for the tests, and `connect-src` in [vercel.json](vercel.json) (only listed here) | `https://pokeapi.co/api/v2` |
| Host of the images | `imagesUrl` in [handlers.ts](src/test/handlers.ts) for the tests, and `img-src` in [vercel.json](vercel.json) (only listed here) | `https://raw.githubusercontent.com` |
| Language, description and title | [index.html](index.html) | English, and the name of the app |
| Palette, spacings and typography | The variables of [src/ui/global.css](src/ui/global.css) | Reds on white, with the colours of text above 4.5:1, and the fonts of the system |
| Style of the code | [prettier.config.js](prettier.config.js) | Prettier's, with single quotes |
| Libraries that the project does without | `forbiddenLibraries` in [eslint.config.js](eslint.config.js) | CSS-in-JS |

## Starting restrictions

**No CSS-in-JS**: the styles go in CSS Modules, with the values of [global.css](src/ui/global.css). That way they add no JavaScript to the budget, and Stylelint checks that colours, spacings and typography come from the variables. The restriction is lifted in `forbiddenLibraries` of [eslint.config.js](eslint.config.js), which is also where a project adds the libraries it does without, each with its reason. The list marks a restriction more than it guarantees it: a CSS framework like Tailwind is not imported, so it gets through.

### A single JavaScript file

Vite splits the JavaScript into several files when the code uses `import()`. If a brief asks for the production assets concatenated into one file, add this to [vite.config.ts](vite.config.ts):

```ts
build: {
  rolldownOptions: {
    output: {
      // Production serves its JavaScript concatenated, even if a dependency uses import().
      codeSplitting: false,
    },
  },
},
```

And this test to [e2e/app.spec.ts](e2e/app.spec.ts), so that it stays that way:

```ts
test('production serves a single JavaScript file, minified', async ({
  page,
}) => {
  const scripts: string[] = [];
  page.on('response', async (response) => {
    if (response.request().resourceType() === 'script') {
      scripts.push(await response.text());
    }
  });

  await page.goto('/', { waitUntil: 'networkidle' });

  expect(scripts).toHaveLength(1);
  // Not minified, React alone takes more than 10,000 lines.
  expect(scripts.join().split('\n').length).toBeLessThan(100);
});
```

## Replacing the example

The example is everything that names Pokémon. To replace it with the first views of the new project:

| Part | Files |
|---|---|
| Types and rules | [src/domain](src/domain/), except `expiration.ts` |
| Requests, validation and hooks | `pokemonList.ts`, `pokemon.ts`, `usePokemonList.ts` and `usePokemon.ts` in [src/data](src/data/), with their tests |
| Views and components | `PokemonListView`, `PokemonView`, `PokemonCard` and `PokemonCardSkeleton` in [src/ui](src/ui/), and the routes of [App.tsx](src/ui/App.tsx) |
| Fixed responses | [src/test/pokeapi](src/test/pokeapi/), the handlers of [src/test/handlers.ts](src/test/handlers.ts), and the folder of the responses in [.prettierignore](.prettierignore) |
| Browser tests | `pokemonListView.spec.ts` and `pokemonView.spec.ts` in [e2e](e2e/), the table of views of [app.spec.ts](e2e/app.spec.ts), and the views of [navigation.spec.ts](e2e/navigation.spec.ts) |
| Lighthouse | The audited views of [lighthouse/config.js](lighthouse/config.js) |
| The API | `VITE_API_URL` in [.env](.env), the content security policy of [vercel.json](vercel.json), and `apiUrl` and `imagesUrl` in [handlers.ts](src/test/handlers.ts), where the tests that stay and Lighthouse read them |

The tests of the pieces that stay, like [App.test.tsx](src/ui/App.test.tsx) for the indicator and the focus, use the example views to navigate: they only need the names of the new links and headings.

## Conventions

The conventions of the code that a linter cannot check, and what is tested at each seam, are in [docs/conventions.md](docs/conventions.md).

## License

[MIT](LICENSE).
