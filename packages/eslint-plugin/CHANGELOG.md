# Change Log

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/)
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- chore(#690): The package list of the README names `@boundaries/graph-data`.

## [7.4.5] - 2026-11-24

### Changed

- chore(#686): The package list of the README names `@boundaries/analysis`.
- chore: Upgrade `@boundaries/policies` to 1.1.0.

## [7.4.4] - 2026-11-15

### Changed

- chore(#514): An internal type of the `no-unknown` rule is a `type` alias instead of an interface. The exported `Config` and `PluginBoundaries` interfaces don't change.
- chore: Upgrade `@boundaries/elements` to 3.3.4, `@boundaries/config` to 1.0.3 and `@boundaries/policies` to 1.0.3.

## [7.4.3] - 2026-11-12

### Changed

- chore: The README links to the playground, with a button next to the documentation one and a section after the installation. Its package list names the published packages without referring to the repository.
- chore: Upgrade `@boundaries/elements` to 3.3.3, `@boundaries/config` to 1.0.2 and `@boundaries/policies` to 1.0.2.

## [7.4.2] - 2026-11-05

### Changed

- chore: Upgrade `@boundaries/elements` to 3.3.2, `@boundaries/config` to 1.0.1 and `@boundaries/policies` to 1.0.1.

### Fixed

- fix(#622): Warn about an element or file descriptor whose `capture` or `baseCapture` is set and is not an array, such as `capture: "name"`, and ignore it. ESLint stopped with an error such as `descriptor.capture.join is not a function` when it loaded any rule, except for the `baseCapture` of a file descriptor, which the plugin used taking each character as a name; write the names in an array to keep using that descriptor.
- fix(#622): Each configuration block uses its own `boundaries/files` descriptors when the settings of several blocks differ only in the `basePattern` or `baseCapture` of a file descriptor. Since 7.0.0, the plugin used the descriptors of the first of those blocks it linted for all of them, so errors may appear or disappear in the others.

## [7.4.1] - 2026-11-02

### Changed

- refactor(#549): The normalization and validation of the settings and rule options move to the new `@boundaries/config` package, which the plugin depends on. The plugin reports the same warnings and errors as before.
- refactor(#550): The descriptions of files and dependencies, the evaluation of the policies and the messages move to the new `@boundaries/policies` package, which the plugin depends on. The plugin reports the same errors as before.
- chore(#549): Type-check the plugin against the types of ESLint 9.39, which the repository develops and tests it with.
- chore: Lint the plugin with the SonarCloud rules that `eslint-plugin-sonarjs` implements.
- chore: The homepage of the package is the [JS Boundaries website](https://www.jsboundaries.dev/), the README is a short introduction that links to it, and the folder of the package in the repository is declared in the `directory` field that npm reads.
- chore: The TypeScript configuration no longer uses two options that TypeScript 6 deprecates: it resolves modules with `node16` instead of `node10`, and it no longer sets `baseUrl`. The build output does not change.
- chore: Upgrade `@boundaries/elements` to 3.3.1.

### Fixed

- fix: Warn when the `boundaries/elements`, `boundaries/types` or `boundaries/files` setting is not an array. The plugin ignored it without saying why.
- fix(#550): When the custom `message` of a dependency that the `dependencies`, `entry-point` or `external` rule does not allow fails to render, for example because of invalid Handlebars syntax or an unknown helper, the error names the message and the policy that sets it, or the rule options. The plugin no longer prints the debug output and the matcher warnings of that dependency before failing.
- fix(#589): Check the dependencies written with a template literal without substitutions, inside the TypeScript assertions `as`, `satisfies`, `<T>` or `!`, with `import x = require()` or with a type import such as `typeof import()`, which were skipped: read the [upgrade notes](https://www.jsboundaries.dev/docs/releases/upgrade-notes/v7-4-1/#newly-checked-dependencies) to check whether your project is affected.

## [7.4.0] - 2026-10-27

### Changed

- chore(#570): Fix the `@param` tags in the TSDoc of internal functions, which named parameters that do not exist or missed some.
- chore: Upgrade `@boundaries/elements` to 3.3.0.

### Fixed

- fix(#510): Imports of Node.js built-in modules only available with the `node:` prefix, such as `node:test` or `node:sqlite`, have the `core` origin instead of `external`: read the [upgrade notes](https://www.jsboundaries.dev/docs/releases/upgrade-notes/v7-4-0/#nodejs-built-in-modules-with-the-node-prefix) to check whether your policies are affected.
- fix(#510): Some extglob patterns now match all the paths they describe, like the same patterns without extglobs (`src/@(foo/**)` now matches `src/foo`, like `src/foo/**`): read the [upgrade notes](https://www.jsboundaries.dev/docs/releases/upgrade-notes/v7-4-0/#extglob-patterns) to check whether your patterns are affected.
- fix(#568): With `boundaries/cache` enabled, which is the default, the files placed next to a linted or imported dot file, such as `.lintstagedrc.js`, no longer get its description or give it theirs, which could change the errors from one run to another: read the [upgrade notes](https://www.jsboundaries.dev/docs/releases/upgrade-notes/v7-4-0/#dot-files-in-element-folders) to find the affected files.

## [7.3.0] - 2026-10-23

### Changed

- perf: Linting is about 2.5 times faster than in v7.2.1: 60% less time with flat config and 57% less with legacy config, measured on the E2E performance fixture of about 5,000 files. Selector templates and normalized selectors are now built once and reused, instead of on every match (#524).
- perf(#489): The capture patterns of element and file descriptors are compiled once, instead of once per linted file. ([@joernroeder](https://github.com/joernroeder))
- perf: `boundaries/cache: false` now disables only the caches of results. Compiled patterns and templates are always kept, so linting with the cache disabled is much faster than before.
- chore: Upgrade `@boundaries/elements` to 3.2.0.

### Fixed

- fix(#494): Nested elements whose folder name starts with, or equals, the name of an ancestor folder (such as `components/Button` inside `components/ButtonGroup/`) now get the right `path`, `fileInternalPath` and parent. Policies that use them may report different errors: read the [upgrade notes](https://www.jsboundaries.dev/docs/releases/upgrade-notes/v7-3-0/#nested-element-paths) to find the affected files.
- fix(#495): `basePattern` restricts element matching again, as documented, after being ignored since v5.1.0. Files matched by mistake until now may become unknown or match another element: read the [upgrade notes](https://www.jsboundaries.dev/docs/releases/upgrade-notes/v7-3-0/#base-pattern-matching) to find them. ([@edoroshenko](https://github.com/edoroshenko))

### Security

- fix(#492): Replace `micromatch` with `picomatch`, which removes `braces` ([GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm), with no patched release) from the production dependencies. ([@edoroshenko](https://github.com/edoroshenko))

## [7.2.1] - 2026-10-21

### Changed

- chore: Upgrade `@boundaries/elements` to 3.1.2 and `eslint-module-utils` to 2.14.0.
- chore: Update devDependencies to their latest patch and minor versions.

### Security

- chore: Upgrade `handlebars` to 4.7.10, which fixes JavaScript injection advisories affecting 4.0.0 to 4.7.9.

## [7.2.0] - 2026-08-09

### Added

- feat(#477): `boundaries/dependencies` and `boundaries/element-types` now warn when an `allow`/`disallow` entry omits the `from`/`to` wrapper (e.g. `allow: [{ element: { type: "helper" } }]` instead of `allow: [{ to: { element: { type: "helper" } } }]`). The bare form keeps working; the warning is suppressible via `boundaries/legacy-warnings: false`. Note that v5-style configs using a legacy `allow`/`disallow` selector (e.g. `allow: ["helper"]`) now emit this warning **in addition to** the legacy-selector warning they already emitted.

### Changed

- refactor(#477): Legacy selector deprecation warnings are now reported per detected syntax form — legacy string selectors, legacy tuple selectors, and element selectors used directly as entity selectors each get their own message with a concrete before/after example. Warnings also say "policy"/"policies" instead of "rule(s)", matching v7 terminology.
- refactor(#477): The "unrecognized selector shape" warning now names only the specific properties (`from`, `to`, `dependency`, `allow`, `disallow`) that failed validation, instead of always listing all five.

### Fixed

- fix(#479): Upgrade `@boundaries/elements`. A `boundaries/files` descriptor without `capture` no longer resets `file.captured` when it matches after a capturing descriptor. Captured values are now merged from every matching file descriptor regardless of declaration order, matching the `boundaries/elements` descriptor behavior. `exclusive` descriptors still reset captured values.
- fix(#477): Legacy selector deprecation warnings now link to the migration guide that actually deprecated the detected syntax. Element selectors used directly as entity selectors (e.g. `{ type: "component" }`) link to the v6-to-v7 entity selectors section instead of the v5-to-v6 guide. The `mode` deprecation warning links to its own section of the v6-to-v7 guide.
- fix: `boundaries/dependencies`/`boundaries/element-types` policies with a bare (unwrapped) `allow`/`disallow` entry and neither `from` nor `to` at the policy level (e.g. `{ allow: { element: { type: "helper" } } }`) no longer invert the policy's meaning or crash the linter on every matched dependency. The bare entry now consistently fills `to`, matching the documented `allow`/`disallow` semantics.

## [7.1.0] - 2026-07-20

### Added

- feat(#466): Add per-descriptor `stopMatching` and `exclusive` options, available on both `boundaries/elements` and `boundaries/files` descriptors. When a `stopMatching` descriptor matches, previously accumulated types/categories at that path level are kept and no further descriptors are evaluated for that level. `exclusive` additionally discards any previously accumulated matches at that level, keeping only its own match, and takes precedence over `stopMatching` when both are set on the same descriptor. Both options apply independently at each path level, so for elements they affect parent elements the same way they affect the main element.
- feat(#466): Add `boundaries/files-single-match` setting. When `true`, only the first matching `boundaries/files` descriptor's category is used and matching stops; default `false` preserves the current accumulation behavior.
- feat(#466): Add `boundaries/elements-single-match` setting, sharing vocabulary with the new `boundaries/files-single-match`. It is the canonical replacement for `boundaries/elements-single-type` and takes precedence over it when both are set.

### Changed

- refactor(#466): `boundaries/elements-single-type` is now deprecated in favor of `boundaries/elements-single-match`. It is kept as a backward-compatible alias, with a deprecation warning, and no behavior change.

### Fixed

- docs: Fix build badge URL in README

## [7.0.2] - 2026-07-07

### Fixed

- fix(#460): `boundaries/dependencies` no longer skips external/core dependencies when their resolved target file is ignored (e.g. `node_modules` paths outside `boundaries/include`). With `checkAllOrigins: true`, these dependencies now reach policy evaluation, matching the documented migration path from the deprecated `boundaries/external` rule.

## [7.0.1] - 2026-07-06

### Fixed

- fix(#457): Upgrade `@boundaries/elements` to v3.0.1. File descriptors now honor a plain `capture` array without requiring `basePattern`. Previously, `capture` on a `boundaries/files` descriptor without `basePattern` always resulted in `file.captured` being `null`.

## [7.0.0] - 2026-07-05

### Highlights

Version 7 introduces the **entity model**: every file is now described along three independent dimensions — its **element** (architectural unit), its **file** (categorized on its own), and the **module** each dependency resolves to. This unlocks multi-dimensional classification and much more precise rules.

- **Upgrade with close to zero config changes.** Everything new is additive and every v6 pattern keeps working, so you can adopt features one at a time, at your own pace. See the Breaking Changes below and the v6-to-v7 migration guide for the one exception.
- **File descriptors (`boundaries/files`).** Categorize files (tests, styles, …) independently of the element they belong to. A file can carry multiple categories.
- **Multi-type elements.** A single element can now match several types at once (opt-in via `boundaries/elements-single-type: false`).
- **Entity selectors in `from` / `to`.** Match rules by element, file, and module properties together — e.g. scope a rule to test files, or to a module's origin.
- **Advanced array matching for types and categories.** `element.types` and `file.categories` now accept query objects (`anyOf`, `allOf`, `noneOf`, `equalsTo`, `atIndex`, `hasLength`) instead of just plain patterns, enabling precise rules like "must have exactly these types" or "must not share a type with the other side" — the latter via the new `expand` operator, which pulls values from the opposite side of the rule at match time.
- **Precise control of external/core dependencies.** Match by module `origin` and `source` directly in `boundaries/dependencies` with `to.module.*`.
- **Richer error messages.** Custom message templates can reference the full entity (`{{to.file.categories}}`, `{{to.module.source}}`, …). Default messages now include entity information too — re-record any exact-string snapshot assertions.
- **Clearer vocabulary and rule names.** The `rules` option is now `policies` (each with an `effect`), `no-unknown` → `no-unknown-dependencies` (now file-aware), and `no-ignored` → `no-ignored-dependencies`. Old names/options keep working with a deprecation warning.

> **Breaking Changes:**
> - If you use the `strict` config with `eslint-disable` comments referencing `boundaries/no-ignored` or `boundaries/no-unknown`, those comments stop suppressing violations (now reported under the new rule names) and may themselves trigger "unused eslint-disable directive" errors. Update the comments to the new rule names, or use the new `strict-legacy` config while you migrate them.
> - Default report messages changed and `no-unknown-files` now considers file descriptors. If you assert exact report strings in snapshots or CI, re-record them after upgrading.

### Added

- feat: Add entity abstraction layer. New `EntityDescription` type combines `element`, `file`, and `module` descriptions into a unified representation.
- feat: Add new selector types: `EntitySelector` with `element`, `file`, and `module` sub-selectors; `FileSelector` with `path`, `categories`, `captured`, `isIgnored`, and `isUnknown`; `ModuleSelector` with `origin`, `source`, and `internalPath`.
- feat: Add file descriptors system. A new `files` property in `DescriptorsConfig` allows categorizing files independently from elements. `FileDescriptor` supports `pattern`, `category`, and `capture` properties. `FileDescription` provides `path`, `categories`, `captured`, `isIgnored`, and `isUnknown` fields.
- feat: Add module origin system. New `ModuleDescription` type with `origin` (`"local"` | `"external"` | `"core"`), `source`, and `internalPath` properties. New matcher methods: `describeModule()`, `isModuleMatch()`, `getModuleSelectorMatching()`, `getModuleSelectorMatchingDescription()`.
- feat: Support entity selectors in rules. The `from` and `to` properties of rule selectors now accept objects with `element`, `file` and `module` sub-selectors, allowing to match by element properties (`type`, `types`, `captured`, `parent`, etc.), file properties (`path`, `categories`, `captured`, etc.) and module properties (`origin`, `source`, `internalPath`). Legacy flat element selectors keep working and are converted internally.
- feat: Add new data to custom message templates. The `from` and `to` template properties now expose `element`, `file` and `module` objects, enabling template variables such as `{{from.element.types}}`, `{{to.file.categories}}`, `{{to.module.origin}}` or `{{to.module.source}}`. Templates using the previous data (`{{from.type}}`, `{{from.elementPath}}`, `{{from.internalPath}}`, `{{from.origin}}`, etc.) keep working for backward compatibility.
- feat: Support the `partialMatch` option in `boundaries/elements` descriptors (default: `true`). Set `partialMatch: false` to match the pattern against the full file path from the project root instead of a suffix. It is the recommended replacement for the deprecated `mode: "full"`.
- feat: Array-valued selector properties accept a new array query object with `anyOf`, `allOf`, `noneOf`, `equalsTo` (ordered, exact length), `atIndex` (`{ index, matches }`, negative index supported), and `hasLength` operators (AND-combined). The `atIndex.matches` field accepts a single value or an array (OR semantics). Supported by `file` selector `categories` and `element` selector `types`.
- feat: `anyOf`, `allOf`, and `noneOf` items in `element.types`, `file.categories`, and `parent.types` / `parents[*].types` accept `{ expand: "{{ path }}" }` objects in addition to plain micromatch pattern strings. The expand item resolves the Handlebars path against the template data at match time and spreads the resulting string array as individual matchers. This enables dynamic cross-side comparisons such as "to element must not share any type with from element" (`noneOf: [{ expand: "{{ from.element.types }}" }]`). Mixed static + expand items in the same array are supported. Empty-operand rules apply when the path resolves to null/undefined: empty `noneOf` always passes; empty `anyOf` never matches.
- feat: Add `element` selector `parents` property: an array query over the full ancestor chain (`parents[0]` is the closest parent). `parent` is unchanged and still matches the closest parent.
- feat: Add `boundaries/legacy-warnings` boolean setting (default `true`). When `false`, the plugin skips all legacy-pattern detection work — element descriptor deprecated-field checks and rule option deprecated-syntax scans — and suppresses the related deprecation warnings, reducing overhead at lint time.
- feat: Add the `boundaries/no-unknown-dependencies` rule, the file-aware successor of `boundaries/no-unknown`. It reports a dependency when the target is unknown, configurable through the new `require` option (`"any"` | `"element"` | `"file"` | `"all"`, default `"any"`), which selects which classification axes the target must be known on to be considered valid. With the default `"any"` it reports only when the target is unknown on both the element and file axes; `"element"` reports when the element is unknown, `"file"` reports when the file is unknown, and `"all"` reports when either axis is unknown.
- feat: Add a `strict-legacy` config (exported as `strictLegacy` from `eslint-plugin-boundaries/config`, and available as `plugin.configs["strict-legacy"]`), identical to `strict` but enabling the deprecated `boundaries/no-ignored` and `boundaries/no-unknown` rule names instead of their `boundaries/no-ignored-dependencies` and `boundaries/no-unknown-dependencies` replacements. Use it temporarily if you use the `strict` config and have `eslint-disable` comments referencing the old rule names that you are not ready to migrate yet.

### Changed

- feat(#348): Upgrade the internal `@boundaries/elements` library to v3, which reorganizes file analysis around entities composed of an element, a file and a module description, and adds file descriptors, module origins and multi-type elements. All of its breaking changes are absorbed by the plugin: legacy selector properties (`type`, `category`, `captured`, `elementPath`, `internalPath`, `origin`), including `internalPath` matching the internal path of external modules, and v6 custom message template data keep working without configuration changes.
- feat: Deprecate the `category` property in element descriptors and element selectors in favor of file descriptor categories, which allow assigning multiple categories to different files within the same element. It keeps working for backward compatibility, but will be removed in a future major version.
- feat: Deprecate the `module` property in dependency metadata selectors (`dependency.module`) in favor of matching the module source through entity selectors (`to.module.source`). It keeps working for backward compatibility.
- feat: Improve default error messages to include the new entity information. Captured values are now formatted as `captured values: key="value"`, the module of external dependencies is reported as `module with origin "external" and module source "..."`, and elements with multiple types report all of them. If you rely on exact report messages (e.g., in snapshots or CI assertions), you may need to update them.
- feat(#348): The `no-unknown-files` rule now takes file descriptors into account: a file is reported only when it does not match any file descriptor pattern and does not belong to any known element. The report message changed from "File does not match any element pattern" to "File does not match any file pattern and does not belong to any known element".
- feat(#348): The missing-classification warning now treats element and file descriptors as equally valid layers. The plugin no longer warns when only `boundaries/files` is configured; it warns only when neither `boundaries/elements` nor `boundaries/files` is defined, and the message now points to both settings.
- feat: Deprecate the `boundaries/no-unknown` rule name in favor of `boundaries/no-unknown-dependencies`. The old name keeps working but prints a one-time rename warning and will be removed in a future major version. The `recommended` (disabled either way) and `strict` presets now reference the new rule name; if you use `strict` with `eslint-disable` comments referencing `boundaries/no-unknown`, update them, or use the new `strict-legacy` config in the meantime.
- feat: Rename the `boundaries/no-ignored` rule to `boundaries/no-ignored-dependencies`. The behavior is unchanged. The old `boundaries/no-ignored` name keeps working but prints a one-time rename warning and will be removed in a future major version. The `recommended` (disabled either way) and `strict` presets now reference the new rule name; if you use `strict` with `eslint-disable` comments referencing `boundaries/no-ignored`, update them, or use the new `strict-legacy` config in the meantime.
- feat: Rename the `rules` option of `boundaries/dependencies` (and the deprecated `element-types`, `entry-point`, and `external` rules) to `policies`, aligning with the new policy/effect vocabulary: a rule contains `policies`, each policy has an `effect` (`allow`/`disallow`), and `default` is the default effect. This removes the "a rule contains rules" overload that motivated the change. The old `rules` option keeps working as a deprecated alias — when both `policies` and `rules` are set, `policies` wins — and using `rules` prints a one-time deprecation warning, suppressible by setting `boundaries/legacy-warnings` to `false`. The public TypeScript exports `RulePolicy`, `RULE_POLICIES_MAP`, `isRulePolicy`, `DependenciesRule`, `EntryPointRule`, and `ExternalRule` are kept as `@deprecated` aliases of `RuleEffect`, `RULE_EFFECTS_MAP`, `isRuleEffect`, `DependenciesPolicy`, `EntryPointPolicy`, and `ExternalPolicy`.
- feat: Rename the `rule` custom message template variable (`{{rule.index}}`, `{{rule.selector}}`) to `policy` (`{{policy.index}}`, `{{policy.selector}}`), matching the `rules` → `policies` rename above. The `{{rule.*}}` variable is kept as a deprecated alias and keeps rendering identically. The public `CustomMessageTemplateRuleContext` type is kept as a `@deprecated` alias of `CustomMessageTemplatePolicyContext`.
- feat: Improve performance by caching the result of merging rule policies.
- feat: Debug output now prints the full entity description (element, file and module) of each file, and the `files` filter of the `boundaries/debug` setting accepts both file selectors and entity selectors.
- feat: Emit a one-time runtime console deprecation warning when a rule uses a legacy element selector — a legacy string or tuple selector, or a plain element-selector object (e.g. `{ type: "component" }`) used directly in `from`/`to`/`target`/`allow`/`disallow` instead of wrapped in an entity selector (`{ element: { type: "component" } }`) — encouraging migration to object-based entity selectors. The warning is harmless and does not change results.
- feat: The `recommended` and `strict` presets no longer enable the deprecated `boundaries/element-types`, `boundaries/entry-point`, and `boundaries/external` rules. Configured without options (as the presets did), these rules are no-ops — the shared rule runner short-circuits when no options are provided — so enabling them added nothing. They remain available in the plugin for projects that configure them explicitly with their own options.
- feat: Add ESLint `meta.deprecated` metadata (message, docs URL, and `replacedBy`) to the deprecated `boundaries/element-types`, `boundaries/entry-point`, `boundaries/external`, and `boundaries/no-private` rules (replaced by `boundaries/dependencies`) and to the deprecated `boundaries/no-ignored` and `boundaries/no-unknown` rule names (replaced by `boundaries/no-ignored-dependencies` and `boundaries/no-unknown-dependencies`). This lets editors and tooling that read ESLint's standard deprecation metadata surface the deprecation, in addition to the existing runtime console warning.

### Breaking Changes

- feat: The `strict` config now enables `boundaries/no-ignored-dependencies` and `boundaries/no-unknown-dependencies` instead of `boundaries/no-ignored` and `boundaries/no-unknown`. If your codebase has `eslint-disable` comments referencing the old rule names, they stop suppressing the corresponding violations (now reported under the new rule names) and may themselves trigger "unused eslint-disable directive" errors. Update the comments to the new rule names (recommended, and required for a future major version), or use the new `strict-legacy` config in the meantime, which keeps enabling the old rule names.
- feat: Remove some TypeScript exports from the public API: the `ElementTypesRule`, `ElementTypesRuleOptions`, `ElementSelectors`, `ElementsSelector` and `ElementSelectorWithOptions` types, the `isElementsSelector`, `isElementDescriptorMode` and `isImportKind` type guards, and the deprecated `IMPORT_KINDS_MAP` constant. Use `DependenciesPolicy`, `DependenciesRuleOptions`, `ElementSelector`, `isDependencyKind` and `DEPENDENCY_KINDS_MAP` instead. This only affects TypeScript users importing these types.

## [6.0.2] - 2026-03-30

### Changed

- chore: Update `handlebars` from `4.7.8` to `4.7.9`. Resolves critical vulnerability [GHSA-2w6w-674q-4c4q](https://github.com/advisories/GHSA-2w6w-674q-4c4q) and multiple High/Medium CVEs in handlebars 4.7.8. See [handlebars 4.7.9 release notes](https://github.com/handlebars-lang/handlebars.js/releases/tag/v4.7.9) for more details.

## [6.0.1] - 2026-03-20

### Fixed

- fix([#438](https://github.com/javierbrea/eslint-plugin-boundaries/issues/438)): Fix `createConfig` helper types when used in Eslint v10.x. Returned type is now compatible both with eslint v9 and eslint v10.

## [6.0.0] - 2026-03-15

### Added

- feat(#383, #388): Add object-based element selector syntax as the recommended way to define element selectors, providing better readability and access to advanced matching features.
- feat(#395): Support `from` and `to` dependency selector objects in the `boundaries/dependencies` rule, enabling matching based on dependency relationship, origin, source, internal path, and more.
- feat(#387): Add optional `category` field to element descriptors to enable multi-dimensional architectural classification.
- feat(#386): Support a `name` property in the `additional-dependency-nodes` setting on each node definition, allowing to identify custom dependency nodes by name in rules and messages.
- feat: Add `checkAllOrigins`, `checkUnknownLocals` and `checkInternals` options to `dependencies` (old `element-types`) rule to allow checking or ignoring dependencies based on their properties. By default, only local dependencies with known elements are checked, and internal dependencies are ignored, as in previous versions.
- feat: Improve debug output, and add `boundaries/debug` setting to allow enabling/disabling it and filtering the traces that are printed.
- feat: Support all element description properties in custom messages templates by using handlebars syntax. Old message templates will continue working as they are, without any change.

### Changed

- feat(#403): Rename `boundaries/element-types` rule to `boundaries/dependencies`. The legacy name is still supported with a deprecation warning.
- feat(#393): Deprecate rule-level `importKind` option in favor of selector-level `dependency.kind`, allowing more granular per-selector control over dependency kind matching.
- feat(#392): Add deprecation warning when using legacy template format (`${ }`), and introduce new Handlebars-style template syntax (`{{ }}`). The legacy format is still supported but will be removed in a future major version.
- feat(#384): Add deprecation warning when using legacy element selector syntax (string or tuple formats).
- feat: Validate and transform different settings and rules only once per different configuration object, and not per rule execution, to improve performance.
- refactor: Refactor the core of the plugin to support the new features and improvements, and to improve code organization, readability and maintainability. It is now fully typed with TypeScript.
- chore: Update dependencies and devDependencies to their latest versions.
- docs(#396): Improve TypeScript typings documentation, enabling better IDE support and autocompletion.
- refactor: Use `node:` prefix for built-in modules.

### Breaking Changes

- feat(#429): Change default value of `boundaries/dependency-nodes` setting to `["import", "export", "require", "dynamic-import"]`. Previously only `import` statements were analyzed by default. To preserve previous behavior, set `"boundaries/dependency-nodes": ["import"]` explicitly in your configuration.
- feat: Disable `no-private` rule by default in recommended configuration, as it is now deprecated and will be removed in a future major version. To preserve previous behavior, set `"boundaries/no-private": [2, { "allowUncles": true }]` explicitly in your configuration.
- Remove `isExternalLibrarySelector` and `isExternalLibrariesSelector` type guards. They are not needed anymore, as external rule is deprecated and external library selectors can be defined using the same `ElementSelector` format.


## [6.0.0-beta.2] - 2026-03-15

### Changed

- refactor: Use `node:` prefix for built-in modules.

### Breaking Changes

- feat: Disable `no-private` rule by default in recommended configuration, as it is now deprecated and will be removed in a future major version. To preserve previous behavior, set `"boundaries/no-private": [2, { "allowUncles": true }]` explicitly in your configuration.

## [6.0.0-beta.1] - 2026-03-14

### Added

- feat(#383, #388): Add object-based element selector syntax as the recommended way to define element selectors, providing better readability and access to advanced matching features.
- feat(#395): Support `from` and `to` dependency selector objects in the `boundaries/dependencies` rule, enabling matching based on dependency relationship, origin, source, internal path, and more.
- feat(#387): Add optional `category` field to element descriptors to enable multi-dimensional architectural classification.
- feat(#386): Support a `name` property in the `additional-dependency-nodes` setting on each node definition, allowing to identify custom dependency nodes by name in rules and messages.
- feat: Add `checkAllOrigins`, `checkUnknownLocals` and `checkInternals` options to `dependencies` (old `element-types`) rule to allow checking or ignoring dependencies based on their properties. By default, only local dependencies with known elements are checked, and internal dependencies are ignored, as in previous versions.
- feat: Improve debug output, and add `boundaries/debug` setting to allow enabling/disabling it and filtering the traces that are printed.
- feat: Support all element description properties in custom messages templates by using handlebars syntax. Old message templates will continue working as they are, without any change.

### Changed

- feat(#403): Rename `boundaries/element-types` rule to `boundaries/dependencies`. The legacy name is still supported with a deprecation warning.
- feat(#393): Deprecate rule-level `importKind` option in favor of selector-level `dependency.kind`, allowing more granular per-selector control over dependency kind matching.
- feat(#392): Add deprecation warning when using legacy template format (`${ }`), and introduce new Handlebars-style template syntax (`{{ }}`). The legacy format is still supported but will be removed in a future major version.
- feat(#384): Add deprecation warning when using legacy element selector syntax (string or tuple formats).
- feat: Validate and transform different settings and rules only once per different configuration object, and not per rule execution, to improve performance.
- refactor: Refactor the core of the plugin to support the new features and improvements, and to improve code organization, readability and maintainability. It is now fully typed with TypeScript.
- chore: Update dependencies and devDependencies to their latest versions.
- docs(#396): Improve TypeScript typings documentation, enabling better IDE support and autocompletion.

### Breaking Changes

- feat(#429): Change default value of `boundaries/dependency-nodes` setting to `["import", "export", "require", "dynamic-import"]`. Previously only `import` statements were analyzed by default. To preserve previous behavior, set `"boundaries/dependency-nodes": ["import"]` explicitly in your configuration.
- Remove `isExternalLibrarySelector` and `isExternalLibrariesSelector` type guards. They are not needed anymore, as external rule is deprecated and external library selectors can be defined using the same `ElementSelector` format.

## [5.4.0] - 2026-02-02

### Added

- feat(#349): Add `boundaries/flag-as-external` setting to allow better control over external module identification

### Removed

- feat(#420): Remove rules validation during linting runtime to improve performance. Validation is performed at configuration load time using eslint schema validation.

### Changed

- chore: bump @boundaries/elements to 1.2.0

## [5.3.1] - 2025-12-06

### Fixed

- fix(#415): Fix elements selector validation error when selector is an empty array

## [5.3.0] - 2025-11-23

### Changed

- docs: Update rule documentation URLs to point to the new [JS Boundaries website](https://www.jsboundaries.dev) instead of the GitHub repository. This change improves accessibility and user experience by directing users to a more user-friendly platform for documentation.

### Fixed

- fix: Add missing `typeof` dependency kind (bump @boundaries/elements to 1.1.1)

## [5.2.0] - 2025-11-15

### Added

- feat: Start supporting new template data and syntax, as described in [#370](https://github.com/javierbrea/eslint-plugin-boundaries/discussions/370). Not added to the documentation yet, as it is still in beta testing phase.
- feat: Add setting `legacy-templates` to enable/disable the old template data and syntax. By default, it is enabled for backward compatibility. Not added to the documentation yet, as the new template data and syntax is still in beta testing phase.
- feat([#371](https://github.com/javierbrea/eslint-plugin-boundaries/discussions/371)): Publish eslint-plugin both to @boundaries/eslint-plugin and eslint-plugin-boundaries package names.
- feat: Add `cache` setting to enable/disable the new cache mechanism used to boost performance. By default, it is enabled. We recommend to keep it enabled unless you experience issues. In such case, please, open an issue describing the problem.

### Changed

- feat: Improve performance in approximately 30% in large codebases by optimizing cache usage and reducing redundant computations when resolving elements and matching rules.
- refactor([#371](https://github.com/javierbrea/eslint-plugin-boundaries/discussions/371)): Extract element descriptors and matching logic to a separate module to improve code organization, readability and reusability.
- refactor: Overall performance improvements and code optimizations.
- feat: Add empty schema to rules without options to validate them correctly.

### Fixed

- fix: Assign internalPaths correctly when in elements setting the mode is 'file' but the pattern matches folders, not files. Now it returns the correct internalPaths instead of the matched folder name.
- fix: Assign relationships correctly in dependencies. Now ancestor and nephew relationships are assigned correctly. Previously, all ancestors with a common parent were considered uncles.

## [5.1.0] - 2025-10-14

### Added

* feat([#346](https://github.com/javierbrea/eslint-plugin-boundaries/issues/346)): Add complete TypeScript typings for all plugin settings and rules. Export the main `Config` type along with individual rule and option types. Support for custom plugin name prefixes.
* feat: Export constants and type guards for settings keys, rule names, and other configuration-related values.
* feat: Introduce `createConfig` helper — ensures valid types, automatically includes the plugin, adds default JS/TS file patterns, and supports custom plugin name prefixes.
* feat: Add `/config` export path, exposing the `createConfig` helper along with related constants and types.
* feat: Validate dependency nodes — display a warning when a node specified through the `additional-dependency-nodes` setting is not a valid `Literal`.
* feat: Add internal consistency checks — show a diagnostic message with a link to the repository issues page when an unexpected situation occurs.
* test: Add `eslint-plugin-boundaries-e2e` private package — runs ESLint programmatically with multiple configurations to ensure plugin reliability across real-world scenarios. Focuses on validating configuration paths, types, and utilities, guaranteeing that the public API behaves correctly post-publication. (Functional behavior remains fully covered by the plugin’s unit tests.)

## [5.1.0-beta.1] - 2025-10-13

### Added

* feat([#346](https://github.com/javierbrea/eslint-plugin-boundaries/issues/346)): Add complete TypeScript typings for all plugin settings and rules. Export the main `Config` type along with individual rule and option types. Support for custom plugin name prefixes.
* feat: Export constants and type guards for settings keys, rule names, and other configuration-related values.
* feat: Introduce `createConfig` helper — ensures valid types, automatically includes the plugin, adds default JS/TS file patterns, and supports custom plugin name prefixes.
* feat: Add `/config` export path, exposing the `createConfig` helper along with related constants and types.
* feat: Validate dependency nodes — display a warning when a node specified through the `additional-dependency-nodes` setting is not a valid `Literal`.
* feat: Add internal consistency checks — show a diagnostic message with a link to the repository issues page when an unexpected situation occurs.
* test: Add `eslint-plugin-boundaries-e2e` private package — runs ESLint programmatically with multiple configurations to ensure plugin reliability across real-world scenarios. Focuses on validating configuration paths, types, and utilities, guaranteeing that the public API behaves correctly post-publication. (Functional behavior remains fully covered by the plugin’s unit tests.)

## [5.0.2] - 2025-10-06

### Changed
- chore: Update dependencies
- refactor: Fix Sonar smells

### Fixed
- docs([#350](https://github.com/javierbrea/eslint-plugin-boundaries/issues/350)): Fix boundaries/elements setting name in README

## [5.0.1] - 2024-11-11

- fix([#340](https://github.com/javierbrea/eslint-plugin-boundaries/issues/340)): Fix bug producing that target option had captured values from the target dependency when templating `${from}` property ([@DeyLak](https://github.com/DeyLak))

## [5.0.0] - 2024-11-05

### Changed

- feat([#329](https://github.com/javierbrea/eslint-plugin-boundaries/issues/329)): Modify dependencies, tests and docs to support eslint v9
- chore([#338](https://github.com/javierbrea/eslint-plugin-boundaries/issues/338)): Bump micromatch dependency to 4.0.8
- docs: Clarify include/exclude precedence in docs ([@robw-mercury](https://github.com/robw-mercury))

## [5.0.0-beta.1] - 2024-07-07

### Changed
- chore: Add changes from release [4.2.2](#4-2-2)

## [4.2.2] - 2024-07-07

### Changed
- chore([#334](https://github.com/javierbrea/eslint-plugin-boundaries/issues/334)): Remove is-core-module dependency ([@wojtekmaj](https://github.com/wojtekmaj))
- chore(dependencies): Bump micromatch to 4.0.7
- chore(devDependencies): Bump @typescript-eslint/eslint-plugin to 7.15.0
- chore(devDependencies): Bump @typescript-eslint/parser to 7.15.0
- chore(devDependencies): Bump eslint to 8.57.0
- chore(devDependencies): Bump eslint-plugin-local-rules to 3.0.2
- chore(devDependencies): Bump lint-staged to 15.2.7
- chore(devDependencies): Bump mindsers/changelog-reader-action action to v2.2.3
- chore(devDependencies): Bump prettier to 3.3.2
- chore(devDependencies): Bump EndBug/version-check action to v2.1.4

## [5.0.0-beta.0] - 2024-06-17

### Changed
- feat: Modify dependencies and tests to support eslint v9
- feat: Remove `plugins` property from preset configurations, given that eslint v9 does not support defining plugins by using strings in the configuration. Added example to the main readme file to show how the plugin and predefined configurations should be used now.
- chore: Migrate self eslint configuration to v9 format.

### Removed
- chore: Drop support for Node.js versions lower than 18.18


## [4.2.1] - 2024-05-16

### Changed
- chore: Bump eslint-module-utils to 2.8.1
- chore: Update devDependencies
- chore: Upgrade Node.js versions used in pipelines. Remove Node.js 16.x. Add Node.js 22.x
- chore: Bump actions/cache to v4
- chore: Bump actions/upload-artifact to v4
- chore: Bump actions/download-artifact to v4

## [4.2.0] - 2024-01-16

### Added
- feat: Add `require` dependency node, enabling to analyze dependencies in `require(...)` calls
- chore: Lint code using eslint-plugin-boundaries in its own codebase

## [4.1.0] - 2024-01-13

### Changed
- feat(#323): Specify which element type has issues during settings validation (Thanks to [@hmnzr](https://github.com/hmnzr))

## [4.0.1] - 2023-12-01

### Fixed
- fix: Avoid error when rule element matchers define a capture key but some element does not have that capture key

## [4.0.0] - 2023-12-01

### Added

- feat(#213): Add `dependency-nodes` setting to allow analyzing dependencies from additional nodes, such as exports or dynamic imports. ([@gridsane](https://github.com/gridsane))
- feat: Add `additional-dependency-nodes` setting to add custom dependency nodes to the default ones. For example, you could enable to analyze dependencies in `jest.mock(...)`, etc. ([@gridsane](https://github.com/gridsane))

### Breaking Changes

- fix: Fixed the error position in multiline imports. See ["how to migrate from v3 to v4" guide](./docs/guides/how-to-migrate-from-v3-to-v4.md).

## [3.4.1] - 2023-11-01

### Changed

- chore(deps): Update dependencies

## [3.4.0] - 2023-08-26

### Added

- feat(#296): Add `root-path` setting to allow defining the root path of the project. It is useful when executing the eslint command from a different folder than the project root.

## [3.3.0] - 2023-08-19

### Added
- feat(#298): Add `importKind` option to `element-types`, `entry-point` and `external` rules. It allows to define if the rule applies when the dependency is being imported as a value or as a type.
- chore: Add meta name and version to plugin exported object
- chore: Handle concurrency in pipelines

### Fixed
- fix(#295): Replace template values in custom messages using a Regexp, so it replaces all occurrences
- fix: Do not throw error when rule contains matchers for captured values but element has not captured values

### Changed
- chore(deps): Update dependencies
- chore(deps): Use NodeJs 16.x, 18.x and 20.x in pipelines
- refactor: Use optional chain expressions

## [3.2.0] - 2023-07-30

### Changed
- feat(#297): Support matching imported external module path in `external` rule using micromatch patterns

## [3.1.1] - 2023-04-03

### Changed
- chore(deps): Update dependencies

## [3.1.0] - 2022-12-06

### Added
- feat(#243): Support templates in rules main matchers. `${from.X}` and `${target.X}` templates are replaced by corresponding captured values
- feat: Add aliases `from` (file) and `target` (dependency) to custom messages templates

### Changed
- chore(deps): Update dependencies

### Fixed

- fix(#260): Avoid wrong caches in external dependencies. Use the dependency source as cache key in that case.
- chore: Fix check-package-version action

## [3.0.0] - 2022-08-30

### Removed
- chore(deps): Drop support for Node.js 12.x

## [2.10.2] - 2022-08-30

### Changed
- chore(deps): Update devDependencies
- chore(renovate): Avoid upgrading chalk to v5

### Removed
- chore(deps): Drop support for Node.js 12.x. (Affects only to dev scripts)

### Fixed
- docs: Fix typo in readme

## [2.10.1] - 2022-05-30

### Changed
- refactor: Fix Sonar smells

## [2.10.0] - 2022-05-30

### Added
- chore(): Run tests also using Node.js v18.x

### Changed
- chore(deps): Update dependencies
- chore(deps): Update devDependencies

## [2.9.0] - 2022-02-22

### Added
- feat(#170): Support custom messages in `no-external` rule config

### Changed
- docs: Minor changes to contributing guidelines
- chore(deps): Update devDependencies

## [2.8.0] - 2021-11-28

### Added
- feat(#171): Support custom messages in `no-private` rule config

## [2.7.0] - 2021-11-27

### Added
- feat(#169): Support custom messages in `entry-point` rule config

### Fixed
- docs: Fix some typos and links in `element-types` rule docs

### Changed
- chore(deps): Update devDependencies

## [2.6.0] - 2021-11-13

### Added
- feat(#87): Support custom messages in `element-types` rule config

### Changed
- feat(#87): Add context about the specific rule forbidding the import to the `element-types` error message. Add information about file and dependency when import is forbidden due to the default configuration.
- refactor: Add isArray and isString utils
- chore(deps): Support any eslint version greater than 6.x in peerDependencies

### Fixed
- fix: Support array of micromatch patterns when replacing captured values
- docs: Fix broken links

### Removed
- feat: Remove cache traces from debug mode

## [2.5.1] - 2021-11-06

### Fixed
- docs(#160): Fix links to debug mode section
- fix(#133): Remove plugin namespace from rules documentation links
- fix(#133): no-private rule had undefined name

### Removed
- docs: Remove npm dependencies badge because david-dm site is down

## [2.5.0] - 2021-11-01
### Changed
- chore(deps): Update devDependencies
- chore(deps): Support any NodeJs version greater than 12.x. Run tests also with NodeJS 17. Use NodeJS 16 in publish pipelines

## [2.4.2] - 2021-08-22

### Added
- docs(#107): Add usage with TypeScript docs

### Changed
- chore(deps): Update devDependencies


## [2.4.1] - 2021-08-16

### Fixed
- fix: Remove trace when ESLINT_PLUGIN_BOUNDARIES_DEBUG is not set

## [2.4.0] - 2021-08-15

### Added
- feat: Improve performance adding internal cache

### Changed
- chore(deps): Update devDependencies

## [2.3.0] - 2021-07-20

### Added
- feat(#131): Add `boundaries/include` option allowing to ignore all by default except files matching the pattern.

### Changed
- feat(#132): Detect paths from any `node_modules` folder as external
- chore(deps): Update devDependencies

## [2.2.0] - 2021-05-29

### Added
- chore(deps): Add node.js v16.x to engines and add tests using it

### Changed
- chore(deps): Update devDependencies
- chore: Migrate Sonar project
## [2.1.0] - 2021-03-25

### Added
- feat: Add basePattern and baseCapture options to elements settings (#97)

### Changed
- chore(deps): Update dependencies

### Fixed
- fix: Avoid crash when import path is broken (#96)

## [2.0.0] - 2021-02-02

### Added
- feat: Support multiple levels of categorization and any type of project structure (#75)
- feat: Support elements as files (#75)
- feat(settings): Added support for `import/resolver` setting
- feat(options): Support micromatch patterns in rules options (#11, #10)
- feat: Add debug mode
- test: Add more than 500 tests using different project structure examples, with different categorization levels, elements as folders, as files, etc.
- test: Add one test for each rules docs example
- chore: Run tests on Windows OS again (#74)

### Changed
- feat(settings): Deprecated `boundaries/types` setting. `boundaries/elements` should be used instead. If it is not present, `boundaries/types` will be used as fallback
- feat(rules): Rename `allowed-types` rule into `element-types` (now it can be used to allow/disallow). Change the format of rule options
- feat(rules): Rename `no-external` rule into `external` (now it can be used to allow/disallow). Change the format of rule options
- feat(rules): Change the format of `entry-point` rule options (now it support allow/disallow format)
- feat(rules): Rename `no-import-ignored` rule into `no-ignored` (the majority of the plugin rules are referred to `import` statements, so it is not necessary to specify it in the rule name)
- feat(rules): Rename `no-import-not-recognized-types` rule into `no-unknown`
- feat(rules): Rename `prefer-recognized-types` rule into `no-unknown-files`
- refactor(core): Use `eslint-module-utils/resolve` to get files and import paths. Use `micromatch` to match settings and options. Adapt the whole core to this new approach

### Fixed
- fix: Support scoped packages in external rule (#59)

### Removed
- feat(settings): Removed `boundaries/alias` setting

### Breaking Changes
- Removed `boundaries/alias` setting. `import/resolver` has to be used instead
- Renamed `allowed-types` rule into `element-types` (now it can be used to allow/disallow). Changed the format of rule options
- Changed the format of `entry-point` rule options (now it support allow/disallow format)
- Renamed `no-external` rule into `external` (now it can be used to allow/disallow). Changed the format of rule options
- Renamed `no-import-ignored` rule into `no-ignored` (the majority of the plugin rules are referred to `import` statements, so it is not necessary to specify it in the rule name)
- Renamed `no-import-not-recognized-types` rule into `no-unknown`
- Renamed `prefer-recognized-types` rule into `no-unknown-files`

## [2.0.0-beta.4] - 2021-01-30

### Added
- feat: debug files and imports info when ESLINT_PLUGIN_BOUNDARIES_DEBUG environment variable exists
- feat: `mode` option in `elements` setting now also accepts `full` as value. Pattern will try to match the full path in that case.
- feat: support defining multiple micromatch patterns in an array in the `pattern` property of `elements` setting.

## [2.0.0-beta.3] - 2021-01-26

### Fixed
- fix: node_modules packages were being recognized as local

## [2.0.0-beta.2] - 2021-01-26

### Fixed
- fix: Add folder resolver-legacy-alias to npm package

## [2.0.0-beta.1] - 2021-01-26

### Added
- feat: Support multiple levels of categorization and any type of project structure (#75)
- feat: Support elements as files (#75)
- feat(settings): Added support for `import/resolver` setting
- feat(options): Support micromatch patterns in rules options (#11, #10)
- test: Add more than 500 tests using different project structure examples, with different categorization levels, elements as folders, as files, etc.
- test: Add one test for each rules docs example

### Changed
- feat(settings): Deprecated `boundaries/types` setting. `boundaries/elements` should be used instead. If it is not present, `boundaries/types` will be used as fallback
- feat(rules): Rename `allowed-types` rule into `element-types` (now it can be used to allow/disallow). Change the format of rule options
- feat(rules): Rename `no-external` rule into `external` (now it can be used to allow/disallow). Change the format of rule options
- feat(rules): Change the format of `entry-point` rule options (now it support allow/disallow format)
- feat(rules): Rename `no-import-ignored` rule into `no-ignored` (the majority of the plugin rules are referred to `import` statements, so it is not necessary to specify it in the rule name)
- feat(rules): Rename `no-import-not-recognized-types` rule into `no-unknown`
- feat(rules): Rename `prefer-recognized-types` rule into `no-unknown-files`
- refactor(core): Use `eslint-module-utils/resolve` to get files and import paths. Use `micromatch` to match settings and options. Adapt the whole core to this new approach

### Fixed
- fix: Support scoped packages in external rule (#59)

### Removed
- feat(settings): Removed `boundaries/alias` setting

### Breaking Changes
- Removed `boundaries/alias` setting. `import/resolver` has to be used instead
- Renamed `allowed-types` rule into `element-types` (now it can be used to allow/disallow). Changed the format of rule options
- Changed the format of `entry-point` rule options (now it support allow/disallow format)
- Renamed `no-external` rule into `external` (now it can be used to allow/disallow). Changed the format of rule options
- Renamed `no-import-ignored` rule into `no-ignored` (the majority of the plugin rules are referred to `import` statements, so it is not necessary to specify it in the rule name)
- Renamed `no-import-not-recognized-types` rule into `no-unknown`
- Renamed `prefer-recognized-types` rule into `no-unknown-files`

## [1.1.1] - 2020-12-11
### Added
- chore(deps): Add Node.js 10.x support while it is in maintenance

### Changed
- chore(ci-cd): Migrate build and publish pipelines to github actions
- chore(deps): Update dependencies

### Fixed
- fix(#65): Fixed error on dependency scanning when dependencyInfo.name is null (thanks to @skurfuerst)

## [1.1.0] - 2020-11-12
### Added
- feat(no-external): Allow forbid importing external libraries specifiers
- chore(ci-cd): Add github workflows for publishing to gpr and check package version
- chore(engines): Add node v15.x to engines

### Fixed
- fix(no-external): Do not allow importing subfolders of forbidden external libraries

## [1.0.2] - 2020-10-18
### Added
- chore: Run tests on Windows OS in pipelines

### Fixed
- fix: Plugin was not working properly on Windows

## [1.0.1] - 2020-08-27
### Changed
- chore: Update dependencies

### Fixed
- docs: Fix typo

## [1.0.0] - 2020-06-13
### Added
- test(unit): Add unit tests
- test(coverage): Increase coverage threshold to 100
- feat(logs): Add chalk to warning logs

### Changed
- refactor: Remove duplicated code

## [1.0.0-beta.3] - 2020-06-12
### Fixed
- fix(no-external): Fix no-external rule. There was an error reading options, so it was not being applied.
- fix(prefer-recognized-types): Do not apply prefer-recognized-types rule to ignored files.
- fix(rules): Ignore dependencies in all rules (except no-import-ignored) if they are marked as ignored

## [1.0.0-beta.2] - 2020-06-11
### Fixed
- fix(helpers): Avoid error in helper when an element is not recognized

## [1.0.0-beta.1] - 2020-06-11
### Added
- First pre-release
