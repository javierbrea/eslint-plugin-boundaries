# AGENTS Instructions — `ui-kit`

Package-scoped agent instructions for `@boundaries/ui-kit` (Nx project `ui-kit`, private): the MUI theme, the theme root and the domain-free React components that `packages/playground` and `packages/graph` are built with, and that any other React component of the repository takes its look from. The website bundles it through the packages that use it.

## Contract with a consumer

- No component names a concept of a consumer: one that does belongs to that consumer. The package imports from no consumer and from no host (the Docusaurus aliases, Infima; lint-enforced in `eslint.config.mjs`).
- A consumer renders its content inside one `ThemeRoot`, which gives it the theme. The components read the `--jsb-*` custom properties that the host of the page loads from `@boundaries/design-tokens`, and follow the `data-theme` attribute of its `<html>`. No file of the package imports `design-tokens`, so it does not depend on it.
- The package never adds global styles, never changes the attributes of `<html>` and never reads or writes `localStorage`. `src/providers/ThemeRoot/` keeps MUI from doing so.
- It has three entries, and a consumer imports nothing else of it. `@boundaries/ui-kit` (`src/index.ts`) is the only one that production code imports. `@boundaries/ui-kit/testing` (`src/testing.ts`) holds the jsdom page objects with their base, the test support, and the constants that a consumer reads only in its tests, for the specs, page objects and mocks of a consumer. `@boundaries/ui-kit/playwright` (`src/playwright.ts`) holds the Playwright page objects and their base; `.agents/rules/playwright-testing.md` covers its files and its build.
- The first two entries are one build, whose shared code exists once (`tsup.config.js` says why). A spec of a consumer can spy on a component of `@boundaries/ui-kit` only while nothing that `./testing` exports imports that component, because a shared component is a re-export that cannot be redefined. `./testing` imports Testing Library and does not bundle it, so its two packages are devDependencies at the exact versions that the `package.json` of each consumer has: the page objects then share the copy that the specs of the consumer render with.
- The specs of `packages/playground` name the class of the root (`ROOT_CLASS` in `src/helpers/theme/theme.constants.ts`) and the prefix of the theme's CSS variables (`CSS_VAR_PREFIX` in `theme.ts`), and the chunk marker of `test/website-e2e` is that class, so a change of either changes those too.

## Layering

`src/` has one folder per layer, each with one folder per element: `helpers/`, `atoms/`, `molecules/`, `providers/`, and `testing/` for the test support. What each layer imports is lint-enforced with the workspace `eslint-plugin-boundaries`; read `eslint.config.mjs` for the policy in force, and classify a new layer folder there before using it. The conventions for the files of an element and for its tests are the ones of the playground, in `.agents/rules/playground-components.md` and `.agents/rules/playground-testing.md`.

A new component is exported from `src/index.ts` with its props type, and its page object from `src/testing.ts`. The lint of a consumer tells the layers of this package apart by name, so a new molecule or provider is added to the lists of `createUiKitPolicies` in `support/eslint-config/index.js` too.

## Theme

- `src/helpers/theme/` and `src/providers/ThemeRoot/` scope MUI to the root element: the theme's CSS variables have their own prefix and apply to that element, each color scheme under the host's `data-theme`; one Emotion cache with its own key serves every root of the page; there is no `CssBaseline`.
- Overlays render inside the root element, where the variables are. So while a dialog is open, MUI locks the scroll of the root element and not of the page, and the host's elements stay in the accessibility tree.
- Styles follow the color scheme through CSS only (`theme.vars`, `theme.applyStyles`). With CSS variables, `useTheme().palette` is always the light scheme, and `useColorScheme()` follows the system preference instead of the host, so no code reads the scheme from either.
- Text styles come from the type scale in `src/helpers/theme/typography.ts`: a component spreads `theme.typography.<variant>` in `styled`, and never writes a literal font size, font weight or `font` shorthand. The focus ring, the row hover and the look of a control whose value is not the default one are `FOCUS_RING`, `HOVER_BACKGROUND` and `HIGHLIGHTED`, not copies.
- The types that the theme adds to MUI are `declare module` blocks inside `theme.ts` and `typography.ts`, because the build leaves a `.d.ts` file of `src/` out of its declarations and a consumer would lose them.
- Every style lives in JavaScript, so the package exports no CSS file.
- React, React DOM, `@mui/material`, `@emotion/react` and `@emotion/styled` are peer dependencies, so that each host has one instance of their context. Each peer is also a devDependency at the exact version that `packages/website/package.json` has, as `packages/playground/AGENTS.md` ("Stack") says for the playground.

Primary checks: `lint`, `check:types`, `check:spell`, `test:unit`, `check:pom-parity`, `build`, `build:playwright`.
