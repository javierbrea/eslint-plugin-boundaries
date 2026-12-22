# Agent Guidelines

These instructions apply to all agent-driven changes in this repository.

## Language Policy

All repository artifacts must be written in English.

- Code, comments, test names and descriptions, documentation, and configuration messages must be in English.
- The agent can converse in other languages with users, but any output persisted to the repository (files, code, docs, test titles) must be in English.

## Repository Overview

This repository is a pnpm + Nx monorepo containing the `@boundaries` packages: six published libraries (`elements`, `config`, `policies`, `analysis`, `graph-data`, `eslint-plugin`), the private `playground` and `graph` React components, the private `ui-kit` package with the MUI theme and the domain-free components they are built with, the private `design-tokens` package with the tokens and fonts that the website, the playground and the graph share, a Docusaurus website that renders the playground, examples, and shared support configs. Projects live under `packages/`, `examples/`, `support/`, and `test/`.

Each package's own `README.md` covers its functionality and usage for consumers. Agent-facing implementation guidance — layering, hard constraints, entry points — lives in that project's own `AGENTS.md` instead; see below.

## Where the rules live

- **Per-file-type conventions** (TypeScript `type`/`interface` usage, unit-test structure, ESLint rule authoring, Nx `project.json` shape, changelog/versioning, docs authoring) live in `.agents/rules/` (symlinked as `.claude/rules/`) and load automatically when an agent touches a matching file. Browse that directory for the current list — do not assume this file is exhaustive.
- **Each project's own layering and hard constraints** (e.g. `eslint-plugin`'s boundary-element types, `elements`' Descriptor/Matcher grid) live in **its own `AGENTS.md`** — load `<project>/AGENTS.md` before implementing or reviewing a change there.
- **Architecture that spans projects** (the dependency graph between packages, the Nx target graph) lives in the **[`repo-architecture` skill](./.agents/skills/repo-architecture/SKILL.md)** — load it before designing anything cross-package.
- **Long-form reference docs** (per-rule documentation, ADRs, the contributing workflow) live in **[`docs/`](./docs/)** — non-normative companions to the rules/skills above: when a `docs/` file and a rule or skill disagree, the rule/skill wins.
- **A project's own `eslint.config.*` is ground truth over prose** wherever this repo lint-enforces its own layering (it dogfoods `eslint-plugin-boundaries` on itself) — read the config for the exact policy in force rather than trusting a paraphrase.
- **Before implementing or proposing any change, read the related project's `AGENTS.md`.** If a change conflicts with it, either follow it or update it in the same change; do not silently diverge.
- Every change of the code, the tests or the configs goes through the `implement-change` skill. A change of documentation only, such as an agent doc, a `README.md` or a docs page, is reviewed by a `reviewer` subagent before it is shown. The review comments of a pull request are addressed with the `address-review-comments` skill.
- PRs target the `release` branch. The branching model, merge strategy and release procedure are in `.github/CONTRIBUTING.md` (run releases with the `release` skill); changelog entries and version bumps follow `.agents/rules/changelog-and-versioning.md`.
- Plans for multi-step changes go in `.agents/plans/`, which is git-ignored; no committed file may depend on them. The `write-plan` skill says how a plan is laid out, shared on an integration branch and kept true.
- Issues are filed with the `create-issue` skill, and text written for people on GitHub or in plans follows the `writing-style` skill.

## Commands

The repository uses `pnpm` and Nx. Projects share the same target names: `lint`, `check:types`, `check:spell`, `build`, `build:playwright` (the Playwright page objects, apart from the production build), `check:pom-parity` (each Playwright page object against its jsdom sibling), `test:unit`, `test:mutation`, `test:e2e` and `check:all` (all the checks plus the builds). Test targets, `build:playwright` and `check:pom-parity` exist only in the projects that define them.

```bash
# One project
pnpm nx <target> <project> --output-style=stream
# Every project that defines the target, dependencies first
pnpm nx run-many -t <target> --all
# One unit spec; --coverage=false makes any unit run faster
pnpm nx test:unit eslint-plugin <file-path-relative-to-package> --output-style=stream --coverage=false
# Install dependencies
pnpm install
```

- **Through Nx:** use it for `build`, `check:all`, and any time you can't be sure the dependency graph is fresh (after pulling, switching branches, before a commit/PR). Nx resolves task dependencies and caches results.
- **Directly in the package:** for a tight single-file loop once the relevant upstream build is fresh, run `cd packages/<package-name> && pnpm test:unit <file> --coverage=false`. It is faster and passes native flags straight through.

## After Making Changes

1. Lint the modified file: `pnpm nx lint <package-name> <path-to-modified-file> --output-style=stream --fix`.
2. Run tests for the modified file immediately after changes, with `--coverage=false` for speed during development (see `.agents/rules/unit-testing.md` for test conventions).
3. Run the full package suite once the focused test passes.
