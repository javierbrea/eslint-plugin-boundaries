import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import type {
  ProjectAnalysis,
  ProjectDependency,
  ProjectDependencyTarget,
} from "@boundaries/analysis";

import type { SmallProjectChanges } from "./analyses.types";

const APP = "src/app/index.ts";
const AUTH = "src/modules/auth/index.ts";
const CART = "src/modules/cart/index.ts";
/** Another file of the element of `CART` */
const CART_TOTAL = "src/modules/cart/total.ts";
const PRICE = "src/components/Price/index.ts";
/** The only file with a category */
const PRICE_SPEC = "src/components/Price/index.spec.ts";
const BUTTON = "src/components/Button/index.ts";
const FORMAT = "src/helpers/format/index.ts";
/** The settings ignore it */
const GENERATED = "src/generated/api.ts";
/** It has no element and no category */
const RELEASE = "scripts/release.ts";

/** The element descriptors of the small project: its modules capture `domain`, and its components `component` */
const ELEMENTS: readonly unknown[] = [
  { type: "app", pattern: "app" },
  { type: "module", pattern: "modules/*", capture: ["domain"] },
  { type: "component", pattern: "components/*", capture: ["component"] },
  { type: "helper", pattern: "helpers/*" },
];

/** The file descriptors of the small project */
const FILE_DESCRIPTORS: readonly unknown[] = [
  { category: "test", pattern: "**/*.spec.ts" },
];

/** The policies of the small project. The last one decides nothing, because no file of the app imports a test */
export const SMALL_PROJECT_POLICIES: readonly unknown[] = [
  {
    from: { element: { type: "app" } },
    allow: { to: { element: { type: "module" } } },
  },
  {
    from: { element: { type: "module" } },
    allow: { to: { element: { type: ["module", "component"] } } },
  },
  {
    from: { element: { type: "component" } },
    allow: { to: { element: { type: "helper" } } },
  },
  {
    from: { element: { type: "helper" } },
    disallow: { to: { element: { type: "component" } } },
  },
  {
    from: { element: { type: "app" } },
    disallow: { to: { file: { categories: "test" } } },
  },
];

/**
 * Builds a dependency.
 * @param from The file that has it.
 * @param target What it points to.
 * @param source What its statement writes.
 * @param changes What differs from the import of a value.
 * @returns The dependency.
 */
function createDependency(
  from: string,
  target: ProjectDependencyTarget,
  source: string,
  changes: Partial<ProjectDependency> = {}
): ProjectDependency {
  return {
    from,
    target,
    source,
    syntax: "import",
    importKind: "value",
    specifiers: [],
    ...changes,
  };
}

const DEPENDENCIES: readonly ProjectDependency[] = [
  // Allowed, by the policies 0, 1 and 2
  createDependency(APP, { kind: "file", path: AUTH }, "../modules/auth"),
  createDependency(APP, { kind: "file", path: CART }, "../modules/cart"),
  createDependency(
    CART,
    { kind: "file", path: PRICE },
    "../../components/Price"
  ),
  createDependency(
    AUTH,
    { kind: "file", path: BUTTON },
    "../../components/Button"
  ),
  createDependency(
    PRICE,
    { kind: "file", path: FORMAT },
    "../../helpers/format"
  ),
  // Allowed in both directions, between two elements of one type
  createDependency(AUTH, { kind: "file", path: CART }, "../cart"),
  createDependency(CART, { kind: "file", path: AUTH }, "../auth", {
    importKind: "type",
  }),
  // Disallowed by the policy 3, and by the default
  createDependency(
    FORMAT,
    { kind: "file", path: PRICE },
    "../../components/Price"
  ),
  createDependency(BUTTON, { kind: "file", path: CART }, "../../modules/cart"),
  // Not checked: inside an element, and on modules outside the project
  createDependency(CART, { kind: "file", path: CART_TOTAL }, "./total"),
  createDependency(PRICE_SPEC, { kind: "file", path: PRICE }, "."),
  createDependency(PRICE, { kind: "external", name: "react" }, "react"),
  createDependency(RELEASE, { kind: "external", name: "node:fs" }, "node:fs"),
];

/**
 * Evaluates the small project, a shop whose types depend on each other in both directions.
 * @param changes What differs from its config.
 * @param changes.policies The policies of the rule.
 * @param changes.elements The element descriptors.
 * @param changes.files The file descriptors.
 * @returns The analysis, a new object each time.
 */
export function evaluateSmallProject({
  policies = SMALL_PROJECT_POLICIES,
  elements = ELEMENTS,
  files = FILE_DESCRIPTORS,
}: SmallProjectChanges = {}): ProjectAnalysis {
  const config = analyzeConfig({
    settings: {
      "boundaries/elements": elements,
      "boundaries/files": files,
      "boundaries/ignore": ["src/generated/**"],
    },
    rules: {
      "boundaries/dependencies": [2, { default: "disallow", policies }],
    },
  });

  return evaluateProject(config, {
    files: [
      APP,
      AUTH,
      CART,
      CART_TOTAL,
      PRICE,
      PRICE_SPEC,
      BUTTON,
      FORMAT,
      GENERATED,
      RELEASE,
    ],
    dependencies: DEPENDENCIES,
  });
}

/** The analysis of the small project: dependencies that are allowed, disallowed, not checked and in both directions, external modules, captured values, an unknown file, an ignored one and a policy that decides nothing */
export const SMALL_ANALYSIS: ProjectAnalysis = evaluateSmallProject();

/** The analysis of the same project with one policy more, before the others, so that each of them has another position */
export const OTHER_POLICIES_ANALYSIS: ProjectAnalysis = evaluateSmallProject({
  policies: [
    { disallow: { to: { file: { categories: "test" } } } },
    ...SMALL_PROJECT_POLICIES,
  ],
});

/** The analysis of a project with no file, no dependency and no rule */
export const EMPTY_ANALYSIS: ProjectAnalysis = evaluateProject(
  analyzeConfig({}),
  { files: [], dependencies: [] }
);
