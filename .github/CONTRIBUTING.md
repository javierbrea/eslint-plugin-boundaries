# How to contribute

# Table of Contents

- [Getting started](#getting-started)
- [Contributing workflow](#contributing-workflow)
- [Package Tasks](#package-tasks)
- [Branching model](#branching-model)
- [Pull Request](#pull-request)
- [Release process](#release-process)
   - [Versioning](#versioning)
   - [Publishing](#publishing)
   - [Trusted publishing](#trusted-publishing)
- [License](#license)
  - [Licensing of new files](#licensing-of-new-files)
  - [Public Domain](#public-domain)
- [Code of Conduct](#code-of-conduct)
- [Contributor License Agreement](#contributor-license-agreement)

# Getting started

This repository is a [Pnpm](https://pnpm.io/es/) and [Nx](https://nx.dev/react) monorepo that contains multiple packages. Each package can be built, tested, and linted independently.

Every package has to be created in the `packages` folder. Each one must contain its own package.json file, and it can have its own dependencies. Common dependencies for development and testing should be added to the root package.json file.

## Installation

Development requires the Node.js version defined in the `.nvmrc` file (run `nvm use` if you use [nvm](https://github.com/nvm-sh/nvm)), and the pnpm version defined in the `packageManager` field of the root `package.json`. pnpm >= 10 switches to that version automatically, and [Corepack](https://nodejs.org/api/corepack.html) can also be used to enable it.

To get started, clone the repository and install the dependencies:

```bash
pnpm install
```

# Contributing workflow

In short, the contributing workflow is as follows:

1. Create an RFC (if needed)
2. Create Issue(s) from RFC
3. Break Down into Sub-Issues (if needed)
4. Add to Project & Assign to Milestone
5. Contributors Pick Up Tasks

Read the full details in the [contributing workflow guide](../docs/contributing-workflow.md).

# Package Tasks

Package task names are standardized across the repository. This enables to define common dependencies and files impacting them in the root `nx.json` file. The following are the most common tasks:

* `lint`: Lints the package.
* `check:types`: Checks the TypeScript types in the package.
* `check:spell`: Checks the spelling in the package.
* `build`: Builds the package.
* `test:unit`: Runs the unit tests.
* `test:mutation`: Runs the mutation tests.
* `test:e2e`: Runs the end-to-end tests.
* `check:all`: Run all the checks and build the package.

You can also rewrite the tasks to fit the package's needs. For example, if a package has special requirements for unit tests, you can define a `test:unit` task in the package's `project.json` file, redefining the Nx inputs, outputs, and dependencies in order to fit the package's needs and optimize the cache accordingly. _(See how the `eslint-plugin` package does this for an example)_

> [!WARNING]
> It is crucial to configure properly the tasks dependencies, input, and output files, so __Nx can keep or clean the cache correctly, avoiding running unnecessary tasks__, both locally or in the pipeline.

## Running tasks in packages

Nx provides a way to run commands in a specific package, taking care of the task dependencies. To run a command in a package, use the following syntax: `pnpm nx run <task> <package>`. For example, to run the unit tests in the `eslint-plugin` package, use the following command:

```bash
pnpm nx test:unit eslint-plugin
```

> ![TIP]
> Using Nx also has the advantage of being able to cache the results of tasks, so if you run the same command again, it will be faster if any file impacting the task has not changed.

## Running a task in all packages

To run a task in all packages, use the following syntax: `pnpm nx run-many <task> --all`. For example, to run the unit tests in all packages, use the following command:

```bash
pnpm nx run-many -t test:unit --all
```

This will run the `test:unit` task in all packages and also the corresponding dependencies, in the right order, so everything is built and tested correctly.

## Running check in all packages
To run all the checks in all packages, use the following command:

```bash
pnpm nx run-many -t check:all --all
```

# Branching model

The repository follows a branching model based on two main branches: `master` and `release`. The `master` branch reflects the latest stable published version of the packages, while the `release` branch is used to prepare the next release.

Some important points to consider:

* __The "master" branch must always reflect the latest stable published version of the packages in the repository__.
* We have a "release" branch for the following reasons:
   * To enable the maintainer to prepare the release of features without having to promote any unpublished changes to the "master" branch. By preparing the release we mainly mean to decide how to group changes in different releases and to update the `CHANGELOG.md` files and the version numbers of the packages accordingly.
   * It is long-lived because we also have bots that will open PRs. So, they can be configured to open PRs to the "release" branch, and their changes will also enter in the process of preparing the release, such as changes from any other contributor.
* __The "release" branch is the default branch for PRs.__ Only a project maintainer should open a PR to the "master" branch, and only when the release is ready to be published.
* Usually, feature branches should be short-lived, and they should be merged into the "release" branch as soon as possible. This way, the changes will be included in the next release, and the feature branch can be deleted.
* When necessary, a medium-lived branch can be created from the "release" branch to group changes that will be released together and require more time to be prepared, such as `release-<version>`. Once the changes are ready, the branch can be merged into the "release" branch.

## Merging strategy

We use the __squash and merge strategy for merging PRs to the release branch__. This means that all the changes in the PR will be squashed into a single commit before being merged. The reasons are:

* To keep the history clean in the release branch
* To make easier to understand the changes in each release.

But we use the __merge commit strategy for merging PRs to the master branch from the release branch__. The reasons are:

* To keep in the history the information about the features that were merged separately into the release branch. This is very important, because we may have changes from different packages in the release branch, or from features that are not related. Squashing all the changes into a single commit would make it difficult to understand or revert the changes for a specific package or feature.
* To avoid having to rebase the release branch every time a PR is merged to the master branch.

# Pull Request

When you're finished with the changes, please ensure the following:

* You have added tests for your changes.
* You have updated the documentation if necessary.
* You have run the linter and fixed any issues.
* __You have added the necessary changes to the `CHANGELOG.md` file__ of each affected package: under the "Unreleased" section at the beginning of the file, or under the section of the new version if your PR also bumps the package version. The changes of the website always go under "Unreleased": its version is set during the release (step 2 of [publishing](#publishing)).
   * A check of the PRs into `release` fails when a PR changes what a package publishes or deploys and adds no entry to its changelog. The `website` changelog also covers the private `playground`, `graph`, `ui-kit` and `design-tokens` packages, which have no changelog of their own, and the `eslint-plugin` changelog covers the root `README.md`, which the plugin publishes. Renovate writes no changelog entries, so its PRs are not checked.
   * When a PR needs no entry, for example because it only changes a feature that is not released yet, a maintainer adds the `skip-changelog` label to it.
* If you change the documentation of a released version, change only the snapshot of the latest version in `packages/website/versioned_docs/`, as [the website's `AGENTS.md`](../packages/website/AGENTS.md) describes. A check of the PRs into `release` fails when a PR changes another snapshot, unless a maintainer adds the `skip-versioned-docs` label to it.
* If your PR bumps the version of a package in its `package.json` file, the bump follows the [versioning](#versioning) section. Bumping the version is not required: depending on other ongoing PRs, it can also be done later, during the release.

When you have checked these points, then you are ready to submit your pull request. To do so, follow these steps:

* __The target branch for the PR should be `release`.__ (Read [branching-model](#branching-model) for more information)
* Fill the PR template. This template helps reviewers understand your changes as well as the purpose of your pull request.
* Don't forget to [link PR to issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue) if you are solving one.
* Enable the checkbox to [allow maintainer edits](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/allowing-changes-to-a-pull-request-branch-created-from-a-fork) so the branch can be updated for a merge. Once you submit your PR, a maintainer will review your proposal. We may ask questions or request additional information.
* We may ask for changes to be made before a PR can be merged, either using suggested changes or pull request comments. You can apply suggested changes directly through the UI. You can make any other changes in your fork, then commit them to your branch.
* As you update your PR and apply changes, mark each conversation as resolved.

# Release process

## Versioning

First of all, you should know that the repository follows the [Semantic Versioning](https://semver.org/) specification. This means that the version number is composed of three parts: `MAJOR.MINOR.PATCH`. __Each package in the repository has its own version number, and it is independent of the others.__ (Except for the dependencies between them, of course)
 
Please, follow these rules to update the version number:

* __MAJOR__: When:
   * You make incompatible API changes, such as removing an option or changing a default value.
   * You change the published types so that code that type-checked against them stops type-checking, even if that code failed at runtime.
   * You drop a Node.js version from the `engines.node` field of a published package.
   * You stop publishing a package under one of its names.
* __MINOR__: When you add functionality in a backwards-compatible manner.
* __PATCH__: When:
   * You make backwards-compatible bug fixes.
   * You bump the version of a dependency which doesn't affect the API of the package. __This includes internal dependencies.__
   * You change the published code without changing its behavior or its API, such as its comments.

> [!WARNING]
> Remember to modify the version of the packages affected by the change in another package. For example, if you modify a package that is used by another one, you should update the version of the dependent package.
  You can use the `pnpm nx graph` command to see the dependencies between the packages. In the future we will try to implement a workflow check to ensure that versions are updated correctly, but for the moment you should do it manually.

## Publishing

Once the PR is approved and merged into the release branch, a project maintainer can start the release process when corresponding (sometimes it is not desired to release the changes immediately, so the maintainer can wait until more changes are merged to release them all together).

The release process is as follows:

1. Prepare the release, either directly on the `release` branch or on a branch. For every package except `website` that has changes in the "Unreleased" section of its `CHANGELOG.md`, or in a version section that has not been released yet:
   * Make sure those changes are in a version section that includes the version number and the release date (`## [X.Y.Z] - YYYY-MM-DD`).
   * Set or check the version number in the `version` field of its `package.json` file, because a contributor PR may have already bumped it.
   * Check that every version named in those changes, or in the website docs written for them, is that same version, because a contributor PR that doesn't bump the version may still name the one it expects. If one doesn't match, update it everywhere it appears.
   * For `elements`, `config`, `policies`, `analysis`, `graph-data` and `eslint-plugin`, set the same version in the `sonar.projectVersion` property of its `sonar-project.properties` file.
   * Check that every package affected by a change in another package has also the correct version number (see [versioning](#versioning)).
2. Give the website a version. Merging `release` into `master` deploys the website, so this release publishes the changes in the "Unreleased" section of `packages/website/CHANGELOG.md`. The current version of the website is the `version` field of `packages/website/package.json`, which is also the first entry of `packages/website/versions.json`.
   * __New version__: when the release bumps `eslint-plugin` and `packages/website/docs/` differs from `packages/website/versioned_docs/version-<current version>/`, the website takes the new `eslint-plugin` version:
      * Set it in the `version` field of `packages/website/package.json`.
      * Run `pnpm nx version website <version>` to create the Docusaurus versioned docs snapshot. Read the [website README](../packages/website/README.md) for more information about versioning.
      * Move the changes in the "Unreleased" section of `packages/website/CHANGELOG.md` to a section of that version with the release date (`## [X.Y.Z] - YYYY-MM-DD`).
   * __Revision__: otherwise, when the "Unreleased" section has changes, the website takes its current version with a `+rev.N` suffix, where `N` is 1 in the first revision of that version and goes up by one in each following one (for example, `7.4.1+rev.1`, then `7.4.1+rev.2`). Move those changes to a section of that version with the release date (`## [X.Y.Z+rev.N] - YYYY-MM-DD`), and leave `packages/website/package.json` and the versioned docs as they are. The suffix starts with `+`, the build metadata of [Semantic Versioning](https://semver.org/#semantic-versioning-specification-semver): with `-`, it would be a pre-release, which comes before the version it names.
   * When the "Unreleased" section has no changes and the website gets no new version, leave the website package, its changelog and its versioned docs untouched.
3. Commit the changes with a message such as `chore(release): Release eslint-plugin v7.2.1 and elements v3.1.2`, or `chore(release): Release website v7.4.1+rev.2` when the release only deploys the website. If the release was prepared on a branch, open a PR into `release` and squash-merge it (see the [merging strategy](#merging-strategy)) before opening the PR to `master`.
4. Open a PR from the `release` branch to the `master` branch:
   * Before opening it, a maintainer who wants the mutation score of `release` runs the "Test Mutation" workflow by hand on `release` from GitHub's Actions tab, because it only runs on its own on `master`.
   * Title: `Release vX.Y.Z`, where `X.Y.Z` is the version number of the `eslint-plugin` package, or `Release website vX.Y.Z+rev.N` when the release only deploys the website.
   * Body: built from the [PR template](./PULL_REQUEST_TEMPLATE.md), in this order: the title as a heading, such as `# Release vX.Y.Z`; one section per released package, copied from its `CHANGELOG.md` (for example, `## eslint-plugin v7.2.1` followed by `## elements v3.1.2`, and `## website v7.2.1` or `## website v7.1.0+rev.1` when the website gets a version); a `## chore` section listing the repository-level changes that are in no package changelog; the template's Agreement; and a `closes #N` line for every issue the release fixes. Closing keywords only take effect when a PR is merged into the default branch (`master`), so this is the PR that closes the issues fixed by the release.
   * Once the PR is approved and merged (with a merge commit, see the [merging strategy](#merging-strategy)), the build pipeline will run in the `master` branch, but packages will not be published yet.
   * The merge also runs the "Test Mutation" workflow on `master`, which updates the mutation score of the README badges.
   * If the release changed the website's documentation, verify that the Algolia search index was successfully updated. If the index is not updated, manually trigger the workflow from GitHub's Actions tab by selecting "Update Website Search Index" and clicking "Run workflow".

     **Background**: Netlify deploy-based workflow triggers cannot pass the GitHub authentication tokens required by the Algolia scraper action. As a workaround, the scraper runs automatically after a delay following deployment. However, this timing may occasionally be insufficient, so manual verification and triggering may be necessary.
   * A release that only deploys the website ends with this step: it gets no GitHub release, because the publishing workflows of step 6 would fail on an `eslint-plugin` version that is already published.
5. Create a single release in GitHub for the whole release. `publish.yml` has no npm token, so every package the release publishes to npm needs a trusted publisher first (see [trusted publishing](#trusted-publishing)). Follow these instructions:
   * Tag: `vX.Y.Z`, where `X.Y.Z` is the version number of the `eslint-plugin` package, which is the main entry point of the repository.
   * Title: A human readable summary of the release, such as `Update dependencies to resolve vulnerabilities`.
   * Description: One section per released package, with the changes copied from the corresponding `CHANGELOG.md` file for the version you are releasing. For example, `## eslint-plugin v7.2.1` followed by `## elements v3.1.2`.
6. Once the release is created, the publishing workflows (`.github/workflows/publish.yml` and `.github/workflows/publish-to-github.yml`) run automatically. A tag without `-beta.` publishes:
   * `@boundaries/elements`, `@boundaries/config`, `@boundaries/policies`, `@boundaries/analysis`, `@boundaries/graph-data` and `@boundaries/eslint-plugin` to the npm registry, skipping the versions that are already published.
   * The plugin also as `eslint-plugin-boundaries` to the npm registry, and as `@javierbrea/eslint-plugin-boundaries` to the GitHub Packages registry. Both fail if that `eslint-plugin` version was already published, which is why every release bumps the `eslint-plugin` version.

   A tag with `-beta.` publishes the same packages to the npm registry with the `beta` tag, and nothing to GitHub Packages.
7. Close the release once the publishing workflows succeed and the versions are on npm:
   * Close the `vX.Y.Z` milestone, and check that the issues the release fixes are in the final column of the project board.
   * Comment on the issues the release fixes, naming the version and linking the GitHub release and, when they exist, the upgrade notes or migration guide of the fix, so that the reporters know how to upgrade.
   * Delete the `chore/release-*` branch and any integration branch of the release.

If another package becomes a main entry point of the repository, it may get its own release, tagged as `<package-name>-vX.Y.Z`.

> [!NOTE]
> For publishing beta versions, remember to set the corresponding package versions with the `-beta.X` suffix, and to create the release following the same instructions as for stable releases. The only difference is that the tag should include the `-beta.X` suffix (for example, `v7.0.0-beta.2`), and the title should include the `Beta` word to make it clear that it is a beta release. What a beta tag publishes differs from a stable one, see step 6.

## Trusted publishing

`publish.yml` publishes to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers): npm authenticates the workflow with OpenID Connect (OIDC) instead of a token, and adds a provenance attestation to every version it publishes.

* Any step of a job with the `id-token: write` permission can obtain a token that publishes. So the `check` job runs `check:all` without it, and the `publish` and `publish-beta` jobs, which have it, restore no cache and only install, build the published packages and publish them.
* Those two jobs run in the `npm` environment of the repository, which only allows deployments from the `v*` tags.
* Each package published to npm (`@boundaries/elements`, `@boundaries/config`, `@boundaries/policies`, `@boundaries/analysis`, `@boundaries/graph-data`, `@boundaries/eslint-plugin` and `eslint-plugin-boundaries`) has a trusted publisher in its settings on the npm website: publisher GitHub Actions, user `javierbrea`, repository `eslint-plugin-boundaries`, workflow `publish.yml`, environment `npm`, and `npm publish` allowed. A trusted publisher cannot be edited, so renaming the workflow file or the environment means deleting it and creating it again in every package.
* A trusted publisher that publishes nothing in the 2 days after its creation expires, and an expired one is deleted before creating it again. So a package whose last published version shows nothing in `npm view <package>@<version> _npmUser.trustedPublisher`, because it has not published with trusted publishing yet, gets its trusted publisher less than 2 days before the GitHub release of step 5.
* Instead of the npm website, a maintainer logged in with 2FA on npm 11.15.0 or later can create a trusted publisher with `npm trust github <package> --file publish.yml --repo javierbrea/eslint-plugin-boundaries --env npm --allow-publish`.
* A trusted publisher can only be added to a package that already exists on npm. So a maintainer creates a new package on npm with placeholder versions, logged in with 2FA on npm 11.15.0 or later, and the GitHub release publishes the version in its `package.json` once it has its trusted publisher:
   1. In a folder outside the repository, write a `package.json` with the name of the package, the version `0.0.0-bootstrap`, a description that says it is a placeholder, its `license` and `repository`, and `"publishConfig": { "access": "public" }`, and a `README.md` that says the same.
   2. Run `npm stage publish --tag bootstrap` in that folder. npm publishes a placeholder of its own, `0.0.0-stage`, with the `latest` tag, and stages `0.0.0-bootstrap`.
   3. Approve it with `npm stage approve <stage-id>`, the id that `npm stage list <package>` shows, once that list shows `status: staged` instead of `validating`, a few minutes after staging. Rejecting it instead removes the package.
   4. Deprecate `0.0.0-bootstrap` and `0.0.0-stage` with `npm deprecate`, and remove the tag with `npm dist-tag rm <package> bootstrap`.

# License

By contributing to this project, you agree that your contributions will be licensed under the [LICENSE](../LICENSE) file in the root of this repository, and that you agree to the [Contributor License Agreement](#contributor-license-agreement).

# Code of Conduct

Please read our [Code of Conduct](../.github/CODE_OF_CONDUCT.md) before contributing.

# Contributor License Agreement

This is a human-readable summary of (and not a substitute for) the [full agreement](./CLA.md). This highlights only some of the key terms of the CLA. It has no legal value and you should carefully review all the terms of the [actual CLA before agreeing](./CLA.md).

* __No Warranty or Support Obligations__. By making a contribution, you are not obligating yourself to provide support for the contribution, and you are not taking on any warranty obligations or providing any assurances about how it will perform.

The [CLA](./CLA.md) does not change the terms of the underlying license used by our software such as the Business Source License, Mozilla Public License, or MIT License. You are still free to use our projects within your own projects or businesses, republish modified source code, and more subject to the terms of the project license. Please reference the appropriate license for the project you're contributing to to learn more.
