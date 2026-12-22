---
id: releases
title: Releases
description: Information about releases, changelogs, and migration guides for the project.
keywords:
  - eslint-plugin-boundaries
  - releases
  - changelog
  - release notes
  - semantic versioning
  - migration guides
---

# Releases

This project follows [semantic versioning](https://semver.org/). Each package in the ecosystem is versioned independently to allow for more granular updates and better dependency management.

## Packages

### eslint-plugin-boundaries

The main ESLint plugin package.

- [Changelog](https://github.com/javierbrea/eslint-plugin-boundaries/blob/master/packages/eslint-plugin/CHANGELOG.md)
- [Release Notes](https://github.com/javierbrea/eslint-plugin-boundaries/releases)

### @boundaries/elements

The core elements package that powers the plugin.

- [Docs](https://github.com/javierbrea/eslint-plugin-boundaries/tree/master/packages/elements/README.md)
- [Changelog](https://github.com/javierbrea/eslint-plugin-boundaries/blob/master/packages/elements/CHANGELOG.md)
- [Release Notes](https://github.com/javierbrea/eslint-plugin-boundaries/releases)

### @boundaries/config

Normalizes and validates the settings and rule options of the plugin, without ESLint.

- [Docs](https://github.com/javierbrea/eslint-plugin-boundaries/tree/master/packages/config/README.md)
- [Changelog](https://github.com/javierbrea/eslint-plugin-boundaries/blob/master/packages/config/CHANGELOG.md)
- [Release Notes](https://github.com/javierbrea/eslint-plugin-boundaries/releases)

### @boundaries/policies

Describes files and dependencies and evaluates the policies of the `dependencies` rule, without ESLint.

- [Docs](https://github.com/javierbrea/eslint-plugin-boundaries/tree/master/packages/policies/README.md)
- [Changelog](https://github.com/javierbrea/eslint-plugin-boundaries/blob/master/packages/policies/CHANGELOG.md)
- [Release Notes](https://github.com/javierbrea/eslint-plugin-boundaries/releases)

### @boundaries/analysis

Evaluates a whole project, given the config as an object, its files and its dependencies, and returns the description of each file and the verdict of each dependency, without ESLint.

- [Docs](https://github.com/javierbrea/eslint-plugin-boundaries/tree/master/packages/analysis/README.md)
- [Changelog](https://github.com/javierbrea/eslint-plugin-boundaries/blob/master/packages/analysis/CHANGELOG.md)
- [Release Notes](https://github.com/javierbrea/eslint-plugin-boundaries/releases)

### @boundaries/graph-data

Aggregates the analysis of a project, as `@boundaries/analysis` returns it, into the nodes, edges, metrics and breakdowns of an architecture graph, without React or ESLint.

- [Docs](https://github.com/javierbrea/eslint-plugin-boundaries/tree/master/packages/graph-data/README.md)
- [Changelog](https://github.com/javierbrea/eslint-plugin-boundaries/blob/master/packages/graph-data/CHANGELOG.md)
- [Release Notes](https://github.com/javierbrea/eslint-plugin-boundaries/releases)

## Upgrade Notes

Some patch and minor releases fix behaviors that a configuration may rely on. Their upgrade notes explain how to check whether your project is affected, and how to adapt your configuration:

- [Upgrading to v7.4.1](./upgrade-notes/v7-4-1.mdx): dependencies written with template literals, TypeScript assertions, `import x = require()` or type imports are checked
- [Upgrading to v7.4.0](./upgrade-notes/v7-4-0.mdx): built-in modules only available with the `node:` prefix are `core`, some extglob patterns match all the paths they describe, and the files next to a dot file no longer share its description when the cache is enabled
- [Upgrading to v7.3.0](./upgrade-notes/v7-3-0.mdx): `basePattern` restricts element matching again, and nested elements get the right `path` and `fileInternalPath`

## Migration Guides

For breaking changes, we provide detailed migration guides to help you upgrade:

- [Migrating from v6 to v7](./migration-guides/v6-to-v7.mdx)
- [Migrating from v5 to v6](./migration-guides/v5-to-v6.mdx)
- [Migrating from v3 to v4](./migration-guides/v3-to-v4.md)
- [Migrating from v1 to v2](./migration-guides/v1-to-v2.md)