# Change Log

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/)
and this project adheres to [Semantic Versioning](https://semver.org/).

> [!INFO]
> Each version is a deployment of the website. A version without a suffix is deployed with the `eslint-plugin-boundaries` release of the same number, and adds the documentation of that release. A version with a `+rev.N` suffix, such as `7.4.1+rev.1`, is a later deployment that keeps the documentation of that version and changes the site or fixes its pages.

## [Unreleased]

### Added

- docs(#690): The Releases page lists `@boundaries/graph-data`, with links to its docs and its changelog.

### Changed

- chore(#687): The theme and the base components of the playground now live in their own private package, `@boundaries/ui-kit`. Nothing changes for visitors.
- chore(#691): `@boundaries/ui-kit` has a menu of options and a field that waits for the user to stop typing, and the texts of `@boundaries/design-tokens` name the graph, which is not on the site yet. Nothing changes for visitors.
- chore(#707): `@boundaries/ui-kit` has a gear icon, which changes nothing for visitors.

### Fixed

- fix(#691): The rows of the menus of the playground, such as the one of the examples, are as tall as intended on wide pages.

## [7.4.5] - 2026-11-24

### Added

- docs(#686): The Releases page lists `@boundaries/analysis`, with links to its docs and its changelog.

### Changed

- chore(#686): The playground evaluates the sketched project through the `@boundaries/analysis` package.
- docs: The home says that more than 5,000 repositories depend on the plugin, and shows up-to-date stars and downloads until the live numbers load.
- chore: Upgrade `react-resizable-panels` in the playground from `4.22.1` to `4.24.0`.

### Fixed

- fix(#686): The playground reads a statement only through a dependency node with a built-in selector of its syntax and import kind, with the `name` and `kind` of the node that reads it, so a type import is no longer checked when only the selector of value imports is kept. It warns at `boundaries/additional-dependency-nodes` when that setting has another selector or makes the nodes of the built-in selectors of a syntax and import kind differ.
- fix(#686): The playground no longer keeps in memory what it described with each version of the settings it evaluated, which grew with every edit of the settings until the page was closed.
- docs(#686): The Playground guide says which dependency nodes the playground reads statements through.

## [7.4.1+rev.4] - 2026-11-19

### Added

- feat: The site counts its visits with Cloudflare Web Analytics, which sets no cookies and stores nothing in your browser, so it runs on www.jsboundaries.dev without asking; the Privacy page describes it.

### Changed

- feat: The consent banner is one sentence long and offers only Accept all and Reject all; the Cookie settings button of the footer still opens the preferences.
- chore: Two build settings change how the site loads Google Analytics: `DISABLE_CONSENT_BANNER=true` loads it without a consent banner while Cookie settings can still turn it off, and `DISABLE_GOOGLE_ANALYTICS=true` leaves it, the banner and Cookie settings out of the site. The Privacy page describes the mode the site was built with.
- docs: The Privacy page and Cookie settings no longer name the host where Google Analytics runs; where it loads has not changed.
- chore: Upgrade `@mui/x-tree-view` in the playground from `9.17.0` to `9.18.0`, and `react-resizable-panels` from `4.16.1` to `4.22.1`.

## [7.4.1+rev.3] - 2026-11-16

### Added

- feat: A Privacy page at `/privacy/` says what the site collects and what it keeps in your browser; the footer links to it.

### Changed

- feat: The site asks for your consent before it loads Google Analytics, which runs only on www.jsboundaries.dev, and the Cookie settings button of the footer changes your choice at any time. Visits from deploy previews, local builds and the test suite are no longer counted.
- chore: The site tells browsers not to show it inside any frame, not to guess the type of its files, and to send other sites only its origin as the referrer.
- chore: Upgrade `@codemirror/lint` in the playground from `6.9.7` to `6.9.8`.

### Fixed

- fix: The playground says that the evaluation failed when its engine cannot check the options of a rule, instead of leaving the rule out and showing a project without problems.

## [7.4.1+rev.2] - 2026-11-15

### Changed

- feat: The playground opens `eslint.config.js` when it loads a project, an example or a link, instead of an empty pane. The cross in the head of the open file or of the config closes it, and the inspector then shows the numbers of the project.
- feat: The `Share` button of the playground, and `Copy link` in its dialog, turn green while they say `Copied`, and fade back to their color afterwards.
- feat: The project tree of the playground has a context menu. Right-click a folder to add a file or a folder inside it, a file to add one next to it, either one to rename or delete it, and the empty space below the rows to add one at the root; Shift+F10 opens it from the keyboard.
- chore(#647): The design tokens and the self-hosted fonts come from the private `@boundaries/design-tokens` workspace package, and the site serves the fonts at the same URLs.
- chore(#514): The `ProjectSource` and `StateStore` types of the playground are `type` aliases instead of interfaces.

### Fixed

- fix: The items of the playground's project tree tell assistive technology their problem count and their `target` tag, the headings of its config inspector no longer skip a level, and accessibility checkers find its config editor in the tab order.

## [7.4.1+rev.1] - 2026-11-12

### Added

- feat(#539): A playground at `/playground/`, linked from the navbar and the home: sketch a project and its boundaries config, and see how each file is classified and which imports are allowed, in the browser, evaluated in a background thread that never blocks the page. A link keeps the whole project, to share it or to open it from the docs, and a new Playground guide explains how to use it.

### Changed

- chore(#634): The comment of the `--jsb-faint` token says that it is meant for shapes, not for text.
- chore(#640): The 404 page marks its content with a test id, and the pages plugin skips `*.playwright.ts` and `*.constants.ts` files, so the helpers of the browser tests never become routes.
- feat: The home shows the Robert C. Martin quote right below the hero and the playground right after "How it works", and its section labels are larger.
- feat: The footer links to the Acknowledgments page once.
- docs: The Overview and Classification pages say that the module layer has no descriptors, and link to the settings that decide when a module is external.
- docs: The Policies, Elements, Files, Modules, Selectors and Settings pages leave deprecated options and syntax to their Legacy pages and link to them. The Legacy pages now also cover the deprecated rules, the legacy selectors in policies and the `elementPath` selector property.
- docs: The text alternatives of the Selectors diagrams describe what the diagrams show.

### Fixed

- docs: The policies of the Overview page now do what they say: with `checkAllOrigins`, only controllers can import `axios`. The sample ESLint message for the model importing a view is the one ESLint prints.
- docs: The Complete Example of the Policies page sets `checkAllOrigins`, without which the policy about `redux` never applied.
- docs: The `boundaries/dependencies` rule page writes the `boundaries/files` patterns from the root of its `src/` project, so that its Correct and Incorrect examples are what ESLint reports.
- docs: The `boundaries/dependencies`, `boundaries/entry-point` and `boundaries/external` rule pages document the `policies` option, with `rules` as its deprecated alias, and their sample error messages are the ones ESLint prints with the configuration of each page.
- docs: The rule pages name the Policies page in their links to its Message Templating section, and the `boundaries/no-private` page says that its message is customized with its `message` option.
- fix(#634): The dimension label of the home drawing has enough contrast to read in both themes.
- docs: The JavaScript tab of the last step of the Quick Start marks every added line of the `boundaries/dependencies` rule, and its copy button keeps their indentation.
- docs: The `importKind` and `target` examples of the Legacy Policy Configuration page have valid syntax and consistent indentation, and their copy button no longer copies a stray `.` line.

## [7.4.1] - 2026-11-02

### Added

- docs(#589): Upgrade notes for v7.4.1, which explain how to check whether the newly checked dependencies affect your project.
- docs(#584): The troubleshooting section of the TypeScript Support guide explains how to fix the type errors of the default imports with `nodenext`, `node16` or `require()`: import from `eslint-plugin-boundaries/config`.
- docs: The Releases page lists the new `@boundaries/config` and `@boundaries/policies` packages, with links to their docs and changelogs.

### Changed

- docs(#589): The `boundaries/dependency-nodes` and `boundaries/additional-dependency-nodes` settings say which dependencies and nodes they check.
- chore: Mark the props of the site components as read-only.
- chore(#557): Render the link preview image with the Chromium of the pinned Playwright version, so it is the same on every machine.
- docs(#584): The path aliases example of the TypeScript Support guide no longer sets `baseUrl`, which TypeScript 6 deprecates.

### Fixed

- docs(#584): The TypeScript Support guide says that the constants and type guards are exported from `eslint-plugin-boundaries/config`; the main entry doesn't export them at runtime.

## [7.4.0] - 2026-10-27

### Added

- docs(#510): Add the v7.4.0 upgrade notes: how to find the imports of Node.js built-in modules with the `node:` prefix and the extglob patterns that the fixes affect, and how to adapt the configuration.
- docs(#568): Add the dot files in element folders section to the v7.4.0 upgrade notes.

### Changed

- docs(#510): The Modules classification page says that the built-in modules that only exist with the `node:` prefix are `core` only with it.
- feat: New visual foundation for the site: color palette, self-hosted Sora and IBM Plex typefaces, smaller base type. The navbar and footer now follow the light or dark theme.
- feat: New home page: blueprint hero with a live-drawn architecture sheet, the three-step walkthrough, feature specification, live GitHub and npm numbers, and a playground preview. The navbar shows the live GitHub stars and a "Get started" button.
- feat: Documentation pages adopt the new design: blueprint code blocks in both themes, semantic admonitions, restyled sidebar, table of contents, tables, search and 404 page.
- feat: Links to the site show a new preview image, in the new design.
- chore(#570): Document every prop of the site components in their TSDoc.

### Removed

- feat: Remove the "Version 7 is here" announcement bar.

### Fixed

- fix: Wide tables and diff code blocks in the docs can be scrolled with the keyboard.
- fix(#572): The element relationship table of the Dependency Metadata page had `relationship.from` and `relationship.to` swapped. It now matches what the plugin returns, and both pages that describe the properties say which side each one describes.

## [7.3.0] - 2026-10-23

### Added

- docs(#495): Add the Upgrade Notes section to the Releases docs, starting with the v7.3.0 notes: how to find the files affected by the `basePattern` fix, and how to adapt the configuration.
- docs(#494): Add the nested element paths section to the v7.3.0 upgrade notes.

### Changed

- docs(#492): The `capture` sections of the Elements and Files classification pages now say that captures use picomatch.
- docs: The `boundaries/cache` setting now explains that it disables only the caches of results, and that compiled patterns and templates are always reused.

## [7.1.0] - 2026-07-20

### Added

- docs(#467): Document `boundaries/files-single-match`, `boundaries/elements-single-match` (canonical replacement for the deprecated `boundaries/elements-single-type`), and the per-descriptor `stopMatching`/`exclusive` options on file and element descriptors, in the Settings reference and the Files/Elements classification pages.
- docs(#431): Add Oxlint integration guide to the documentation, showing how to use the plugin with Oxlint instead of ESLint.

## [7.0.0+rev.1] - 2026-07-17

- docs(#440): Point the TypeScript Support guide to the new in-repo `examples/typescript` folder instead of the standalone `epb-ts-example` repository.

## [7.0.0] - 2026-07-05

### Added

- feat: Add "v6 to v7" migration guide to the documentation.
- feat: Add `HomepageMultiLayer` section to the home page, showcasing multi-dimensional/multi-layer classification.
- feat: Add "v7-launch" announcement bar highlighting file descriptors, multi-dimensional classification and the zero-breaking-changes upgrade, linking to the "v6 to v7" migration guide.
- feat: Add dedicated "Files", "Modules" and "Dependency" pages to the "Classification" section, and per-type pages to the "Selectors" and "Policies" sections.
- feat: Adapt all content and examples in the documentation to the new file descriptors, multi-dimensional classification, and array queries features.

### Changed

- feat: Restructure the sidebar, flattening the single "Setup" section into four top-level sections: "Classification", "Selectors", "Policies" and "Settings".
- feat: Change links in navigation bar to point to the new "Classifications", "Selectors", and "Policies" sections, instead of the old "Setup" section.
- feat: Change footer link from "Setup" to "Settings" section.
- chore: Upgrade Docusaurus from `3.9.2` to `3.10.1`.

## [6.0.0] - 2026-03-15

### Added

- feat(#401): Publish v6.0.0 documentation website with migration guides, updated rules reference, and new selector syntax documentation.
- feat: Add keywords to all pages to improve searchability and SEO.

### Changed

- feat: Adapt docs to the new `object-based` selectors syntax.
- feat: Add "Deprecated Rules" subsection to the sidebar, and move there the deprecated rules documentation.

## [5.4.0] - 2026-02-02

### Added

- feat: Add `boundaries/flag-as-external` setting to allow better control over external module identification
- feat: Add "Monorepo Setup" guide to the documentation, explaining how to configure the plugin in monorepo projects using `boundaries/flag-as-external` setting.
