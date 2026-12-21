# Code conventions

The ones that ESLint checks are only in `eslint.config.js`: the layers, the libraries that the project does without, no `export default`, no `index.ts`, `test` instead of `it`, and `console` only in `src/data/logError.ts`. The others are here. Some of them are also checked on their own, and say so: the CSS ones, by Stylelint, and that every view has a test.

## Folders of `src/ui`

| Folder | What goes in it |
|---|---|
| `views/` | One view per route, with the suffix `View`: `PokemonListView` |
| `components/` | The components that the views use |
| `hooks/` | The interface hooks. The ones that request data go in `src/data`, as `use*.ts` |
| `contexts/` | The state shared by distant components, or kept when the view changes |

- **Each view and each component has its own folder**, with its same name and with its CSS and its test inside: `Header/Header.tsx` and `Header/Header.module.css`. Also if for now there is only a `.tsx`, so that no file has to move when the rest are added.
- **Each context is a single file**, which exports its provider and its hooks: `NavigationContext.tsx`, with `NavigationProvider` and `useNavigationStatus`. It has no folder of its own, because it has no CSS and it is tested through the views.
- **Every view has a test**, and `src/ui/views/views.test.ts` fails if one lacks it. A component or a hook, only in the case that the *View* seam of [Tests](#tests) describes.

## Components

- One component per file, written as a named function: `export function Header()`.
- The props, in an `interface` with the name of the component: `ViewHeadingProps`.

## Data and errors

- **A data hook returns a single `status`, and the data only when there are some.** That way TypeScript does not let anyone read them too early, nor have data and an error at the same time. It is the type `Result` of `src/data/result.ts`:

  ```ts
  type Result<T> =
    | { status: 'loading' }
    | { status: 'error' }
    | { status: 'success'; data: T };
  ```

- **Errors are logged in the `data` layer, with `logError`**, which writes the message and the trace. When the view receives `status: 'error'` they are already in the console, and all it has left to do is show the sentence.

## CSS

Stylelint checks all of them except the one about `visuallyHidden` (`stylelint.config.js`). An exception carries a `stylelint-disable` comment with its reason after `--`, like the `1px` of `visuallyHidden`.

- Classes, in camelCase: `.cardTitle`.
- What only screen readers read has `className="visuallyHidden"`, the only global class. It is in `src/ui/global.css`.
- Colours, spacings and typography come from the variables of `src/ui/global.css`. If one is missing, it is added there.
- Sizes, in `rem`, so that they grow with the font size of the user. Borders, in pixels.

## Tests

Each behaviour is tested at the cheapest of the three seams that can observe it:

| Seam | What is tested there | Where its tests and doubles live | Command for one file |
|---|---|---|---|
| Module | The logic without React, through the public interface of each module: the data of the API turned into ours, the cache and its expiry with the clock under control, and the rules of `src/domain`. | `src/**/*.test.ts`, next to their module. The doubles, in `src/test/`: fixed responses of the API served at the HTTP boundary, not a double of our modules | `npm test -- <file>` |
| View | What the user sees and does on a route, mounted with its router and its contexts in a simulated browser. Components and hooks are tested through it. One has its own test only if it has logic of its own with cases that are hard to provoke from the screen; if it only paints what it receives, its view covers it. | `src/**/*.test.tsx`, next to the view, the component or the hook, with the same doubles of `src/test/` | `npm test -- <file>` |
| Browser | Only what the other two cannot observe, in Chrome and with the production build: that navigating does not reload the document, that each URL opens directly, that the console stays clean, that it can be used with the keyboard, that nothing moves while it loads and that axe finds no violations of WCAG 2.2 AA. axe goes here and not in View because the simulated browser does not compute colours and would miss contrast failures; it goes through each view and each state (error, not found), at desktop and mobile sizes. | `e2e/*.spec.ts`. The requests to the API are intercepted with the same fixed responses of `src/test/` | `npm run test:e2e -- <file>` |

- The name says what is observed, not how it is done: «links to the list».
- A view is mounted with `renderApp(path)`, which includes the router and the contexts.
- Elements are found by their role and their accessible name.

## Comments

- They explain a why that the code cannot tell.
- A value that a new project may want to change carries `Setting:` in its comment, so that `git grep -n 'Setting:'` finds them all. The README lists them.
