import boundaries from "eslint-plugin-boundaries";

import {
  defaultConfigWithoutTypescript,
  typescriptConfig,
  jestConfig,
  reactConfig,
  reactHooksConfig,
  createAliasMockConfig,
  createBarrelConfig,
  createBrowserConfig,
  createComponentFileConfig,
  createComponentImportsConfig,
  createComponentSpecConfig,
  createFixedWaitConfig,
  createUiKitPolicies,
  UI_KIT_PLAYWRIGHT,
  UI_TYPES,
} from "../../support/eslint-config/index.js";

// -----------------------------------------------------------------------------
// Layers of src/. Domains organize the code by concept, then by layer; `shared` holds what no domain owns. The element types below are named after the layer, so the same type applies under `shared/` and under `domains/<domain>/`
// -----------------------------------------------------------------------------

// Every element type
const ELEMENT_TYPES = [
  "contract",
  "helper",
  "data",
  "module-hook",
  "module",
  ...UI_TYPES,
  "testing",
  "app",
];

// Layers that may use React, which are all but the pure ones
const REACT_TYPES = ELEMENT_TYPES.filter(
  (type) => type !== "helper" && type !== "contract"
);

// What each layer may import, always through the entry of the element. Presentational layers climb one step at a time: an atom composes nothing, a molecule composes atoms, an organism composes molecules and organisms, a template composes them all
const UI_ATOM_TARGETS = ["ui-helper", "ui-context", "helper", "contract"];
const UI_MOLECULE_TARGETS = [...UI_ATOM_TARGETS, "ui-atom"];
const UI_ORGANISM_TARGETS = [
  ...UI_MOLECULE_TARGETS,
  "ui-molecule",
  "ui-organism",
];
const UI_TEMPLATE_TARGETS = [...UI_ORGANISM_TARGETS, "ui-template"];

const LAYER_TARGETS = {
  // The host contract depends on nothing of the package
  contract: [],
  // Pure TypeScript: no React, no MUI
  helper: ["helper", "contract"],
  // Where state comes from and lives
  data: ["data", "helper", "contract"],
  // Headless orchestration over data and helpers
  "module-hook": ["data", "helper", "module-hook", "contract"],
  // Connects data to ui, so it reaches every presentational layer
  module: ["data", "module", "module-hook", "helper", ...UI_TYPES, "contract"],
  "ui-helper": ["ui-helper", "helper", "contract"],
  "ui-context": ["ui-context", "ui-helper", "helper", "contract"],
  "ui-atom": UI_ATOM_TARGETS,
  "ui-molecule": UI_MOLECULE_TARGETS,
  "ui-organism": UI_ORGANISM_TARGETS,
  "ui-template": UI_TEMPLATE_TARGETS,
  // Mounts a capability around its children, so it may use any presentational layer
  "ui-provider": [...UI_TYPES, "helper", "contract"],
  // Test support that specs and page objects share
  testing: ["testing", "helper", "contract"],
  // The Graph component, which gives the frame its views
  app: ["module", "data", ...UI_TYPES, "helper", "contract"],
};

// -----------------------------------------------------------------------------
// Element and file descriptors
// -----------------------------------------------------------------------------

// Element patterns are anchored at the package root, so that a folder of the same name elsewhere is never taken for an element. `name` is always the folder of the element
const shared = (type, folder) => ({
  type,
  // The parentheses capture the folder as `scope`, which selects the elements shared by every domain
  pattern: `src/(shared)/${folder}/*`,
  capture: ["scope", "name"],
  partialMatch: false,
});

const domain = (type, folder) => ({
  type,
  pattern: `src/domains/*/${folder}/*`,
  capture: ["domain", "name"],
  partialMatch: false,
});

// The layers that exist both in `shared/` and in every domain. Their folders do not overlap, so their order does not matter, except for the module hooks, which come before the modules because `modules/*` also matches the `hooks` folder
const SHARED_AND_DOMAIN_LAYERS = [
  ["helper", "helpers"],
  ["data", "data"],
  ["module-hook", "modules/hooks"],
  ["ui-helper", "ui/helpers"],
  ["ui-context", "ui/contexts"],
  ["ui-atom", "ui/atoms"],
  ["ui-molecule", "ui/molecules"],
  ["ui-organism", "ui/organisms"],
  ["ui-template", "ui/templates"],
  ["ui-provider", "ui/providers"],
];

const ELEMENTS = [
  { type: "contract", pattern: "src/contract", partialMatch: false },
  { type: "app", pattern: "src/app", partialMatch: false },
  ...SHARED_AND_DOMAIN_LAYERS.flatMap(([type, folder]) => [
    shared(type, folder),
    domain(type, folder),
  ]),
  // Only domains have modules, which connect their own data to ui
  domain("module", "modules"),
  shared("testing", "testing"),
];

const FILES = [
  // The file that an element exposes to the others. Any index.ts matches, so policies also check `fileInternalPath`
  { pattern: "src/**/index.ts", category: "entry" },
  { pattern: "src/index.ts", category: "package-entry" },
  // The script of a worker, which runs in its own thread: only the URL of the factory that creates the worker names it
  { pattern: "src/**/*.worker.ts", category: "worker-entry" },
  { pattern: "src/**/*.spec.{ts,tsx}", category: "test" },
  // Page objects, the only code that knows how a component is queried and driven in a test
  { pattern: "src/**/*.pom.ts", category: "pom" },
  { pattern: "src/**/*.mock.{ts,tsx}", category: "mock" },
  { pattern: "src/**/*.constants.ts", category: "constants" },
  // The Playwright page objects, every `*.playwright.ts` file, as the builds, the coverage and the wait guards take them. They run in Node.js, inside the Playwright runner, and form their own family beside the jsdom page objects
  { pattern: "src/**/*.playwright.ts", category: "playwright" },
  // The second entry of the package, `@boundaries/graph/playwright`, which exports that family
  { pattern: "src/playwright.ts", category: "playwright-entry" },
];

// -----------------------------------------------------------------------------
// Policies
// -----------------------------------------------------------------------------

// The entry of an element. `entry` matches any index.ts, and `fileInternalPath` keeps a nested one, such as the index.ts of a hook that only one module uses, private to its element
const entryOf = (types) => ({
  element: { type: types, fileInternalPath: "index.ts" },
  file: { categories: "entry" },
});

// A package by its name alone is any of its files. `internalPath` leaves only one of them, and it is null for the root of the package
const externalModule = (source, path = {}) => ({
  module: { origin: "external", source, ...path },
});

// The elements of a domain
const elementsOf = (domainName, captured = {}) => ({
  element: { captured: { domain: domainName, ...captured } },
});

// The packages that the data of the graph comes from
const ANALYSIS = externalModule("@boundaries/analysis");
const GRAPH_DATA = externalModule("@boundaries/graph-data");

// The adapter of the layout engine, elkjs, with the script of its worker
const LAYOUT = {
  element: { type: "helper", captured: { domain: "map", name: "layout" } },
};

// The limits of @boundaries/ui-kit, which every package that is built with it shares
const UI_KIT_POLICIES = createUiKitPolicies();

// Every dependency has a module with one of these three origins, so the selector matches any dependency. A file that runs apart from the page starts from it, because the layer matrix of the element that holds the file would allow others, such as React or a component
const ANYTHING = {
  to: { module: { origin: ["local", "external", "core"] } },
};

// The Playwright page objects, and the entry that exports them
const PLAYWRIGHT_CATEGORIES = ["playwright", "playwright-entry"];

// The modules that only Playwright files import: the test runner and the page objects of the ui-kit with the base of them all
const PLAYWRIGHT_MODULES = [
  externalModule("@playwright/test"),
  UI_KIT_PLAYWRIGHT,
];

const POLICIES = [
  // An element may always import itself. Restrictions on test, page object, mock and worker files come after and override this
  { allow: { dependency: { relationship: { to: "internal" } } } },

  // The matrix of layers: each type imports only the entries of the types it lists
  ...Object.entries(LAYER_TARGETS).map(([type, targets]) => ({
    from: { element: { type } },
    allow: { to: entryOf(targets) },
  })),

  // The package entry only exposes the component and the contract
  {
    from: { file: { categories: "package-entry" } },
    allow: { to: entryOf(["app", "contract"]) },
  },

  // External modules: each one belongs to the layers that need it, so a helper stays free of React
  {
    from: { element: { type: REACT_TYPES } },
    allow: { to: externalModule("react") },
  },
  {
    from: { element: { type: UI_TYPES } },
    allow: {
      to: externalModule([
        "@mui/material",
        "@emotion/react",
        "@emotion/styled",
      ]),
    },
  },
  // What each layer takes from @boundaries/ui-kit. It denies the entry for the tests, so it comes before the policy of the test code, which allows it
  ...UI_KIT_POLICIES.production,
  // The host evaluates the project, in a worker of its own, so the graph never loads the evaluation: it only knows the types of what it is given
  {
    disallow: { to: ANALYSIS },
    message:
      "The graph takes from @boundaries/analysis only its types, with import type: the host evaluates the project and passes the result. Specs and shared/testing evaluate the projects that they draw",
  },
  // One place aggregates, so that a change of the options or of the analysis aggregates once, whatever reads the graph
  {
    disallow: { to: GRAPH_DATA },
    message:
      "Only the session domain aggregates the project with @boundaries/graph-data: the other code reads the graph through the hooks of @/domains/session/data/session, and takes from the package only its types, with import type",
  },
  {
    from: { element: { type: ELEMENT_TYPES } },
    allow: {
      to: [ANALYSIS, GRAPH_DATA],
      dependency: { kind: "type" },
    },
  },
  {
    from: { element: { type: "contract" } },
    disallow: { to: GRAPH_DATA },
    message:
      "The contract names no type of @boundaries/graph-data: a host passes the evaluation of @boundaries/analysis and knows nothing of how the graph aggregates it",
  },
  {
    from: elementsOf("session"),
    allow: { to: GRAPH_DATA },
  },
  // The Map is the only view drawn with React Flow and laid out by ELK, whose worker is created by the layout adapter
  {
    disallow: { to: externalModule("@xyflow/react") },
    message:
      "Only the ui layers of the Map import @xyflow/react, and only its root: the host loads its stylesheet, with the one of the graph",
  },
  {
    from: { element: { type: UI_TYPES, captured: { domain: "map" } } },
    allow: { to: externalModule("@xyflow/react", { internalPath: null }) },
  },
  {
    disallow: { to: externalModule("elkjs") },
    message:
      "Only the layout adapter of the Map (src/domains/map/helpers/layout) imports elkjs: its types, with import type from the root, and lib/elk-api.js. The other files of the package hold or load the engine, of 1.6 MB, which only the script of the worker imports, so that it stays out of the page",
  },
  {
    from: LAYOUT,
    allow: {
      to: externalModule("elkjs", { internalPath: null }),
      dependency: { kind: "type" },
    },
  },
  {
    from: LAYOUT,
    allow: { to: externalModule("elkjs", { internalPath: "lib/elk-api.js" }) },
  },
  // Test code and its support may import any external module, such as the testing library
  {
    from: [
      { file: { categories: ["test", "pom", "mock"] } },
      { element: { type: "testing" } },
    ],
    allow: { to: { module: { origin: "external" } } },
  },
  // Except what a mock, a file of shared/testing or a page object may not take from @boundaries/ui-kit, so it comes after the policy above
  ...UI_KIT_POLICIES.testing,

  // Test, page object and mock files are test support: nothing imports them unless a policy below allows it
  {
    disallow: { to: { file: { categories: "test" } } },
    message: "Do not import test files from source code",
  },
  {
    disallow: { to: { file: { categories: "pom" } } },
    message:
      "Only specs and other page objects import a page object. Production code never does",
  },
  {
    disallow: { to: { file: { categories: "mock" } } },
    message:
      "Only specs import a mock. Production code and page objects never do",
  },
  // The Playwright family runs in Node.js, in the Playwright runner, and never in a host or in jsdom: only its own files import it, and only its own files import @playwright/test and @boundaries/ui-kit/playwright. Each of its files imports only those two, the family and constants files, so that the build of the entry holds no React, MUI or component
  {
    disallow: { to: { file: { categories: PLAYWRIGHT_CATEGORIES } } },
    message:
      "Only the Playwright page objects and the ./playwright entry import a Playwright page object. Production code, specs, jsdom page objects and mocks never do",
  },
  {
    disallow: { to: PLAYWRIGHT_MODULES },
    message:
      "Only the Playwright page objects and the ./playwright entry import @playwright/test and @boundaries/ui-kit/playwright: they run in Node.js, in the Playwright runner",
  },
  {
    from: { file: { categories: PLAYWRIGHT_CATEGORIES } },
    disallow: ANYTHING,
    message:
      "A Playwright page object imports only @playwright/test, @boundaries/ui-kit/playwright, other Playwright page objects and constants files. The ./playwright entry imports only the page objects and @boundaries/ui-kit/playwright. They load no React, MUI or component",
  },
  {
    from: { file: { categories: "playwright" } },
    allow: {
      to: [
        ...PLAYWRIGHT_MODULES,
        { file: { categories: ["playwright", "constants"] } },
      ],
    },
  },
  {
    from: { file: { categories: "playwright-entry" } },
    allow: { to: [UI_KIT_PLAYWRIGHT, { file: { categories: "playwright" } }] },
  },
  {
    disallow: { to: { file: { categories: "worker-entry" } } },
    message:
      "The script of a worker runs in its own thread: only the factory of the worker names it, through new URL, so that what it imports stays out of the page",
  },
  {
    from: { file: { categories: "worker-entry" } },
    disallow: ANYTHING,
    message:
      "The script of the worker of the layout imports only the engine, elkjs/lib/elk-worker.min.js, which answers the page by itself: the code of the graph runs in the page",
  },
  {
    from: { ...LAYOUT, file: { categories: "worker-entry" } },
    allow: {
      to: externalModule("elkjs", { internalPath: "lib/elk-worker.min.js" }),
    },
  },

  // A spec may import the entry of any element, which includes the testing support, and the page objects, constants and mocks that it drives, by file
  {
    from: { file: { categories: "test" } },
    allow: {
      to: [
        entryOf(ELEMENT_TYPES),
        { file: { categories: ["pom", "constants", "mock"] } },
      ],
    },
  },
  // A page object composes the page objects of the components it contains and the testing support
  {
    from: { file: { categories: "pom" } },
    allow: {
      to: [{ file: { categories: ["pom", "constants"] } }, entryOf("testing")],
    },
  },
  // A mock wraps its own element, so it reads the entries of the others
  {
    from: { file: { categories: "mock" } },
    allow: { to: entryOf(ELEMENT_TYPES) },
  },

  // The domains depend on each other in one direction: every one may read the session, and only the app knows the others. These limits come last, so that no allowance above reopens them, and they name only the session, so that a new domain has them from the start
  {
    from: { element: { captured: { scope: "shared" } } },
    disallow: { to: elementsOf("*") },
    message: "shared never depends on a domain: any domain can depend on it",
  },
  {
    from: elementsOf("session"),
    disallow: { to: elementsOf("!session") },
    message:
      "The session domain depends on no other domain, so that every other domain can depend on it",
  },
  {
    from: elementsOf("!session"),
    disallow: {
      to: elementsOf("!(session|{{ from.element.captured.domain }})"),
    },
    message:
      "The filters, the inspector, the frame and each view depend only on the session domain and on shared: what one tells another goes through the session, and the app gives the frame the filters, the inspector and the views that it places",
  },
];

// -----------------------------------------------------------------------------
// Syntax guards. The ones that every package of components shares come from support/eslint-config; what follows is what only the graph has
// -----------------------------------------------------------------------------

// The harness stands in for a host: it takes the graph from "../src" and what a host provides, such as the tokens and the fonts, from workspace packages, never from a file of another package
const HARNESS_IMPORT_PATTERN = {
  group: ["../../*"],
  message:
    'The harness imports the graph from "../src" and another package by its name, as a host does, never by a relative path.',
};

// Specs of components, which go through page objects. The specs of code that renders no component drive probe components, or none, so they query the DOM as they need
const COMPONENT_SPECS = {
  files: ["src/{app,shared,domains}/**/*.spec.{ts,tsx}"],
  ignores: [
    "**/helpers/**",
    "**/data/**",
    "**/contexts/**",
    "**/hooks/**",
    "src/shared/testing/**",
  ],
};

// The Playwright page objects and the entry that exports them
const PLAYWRIGHT_FILES = ["src/playwright.ts", "src/**/*.playwright.ts"];

export default [
  ...defaultConfigWithoutTypescript,
  // The project that dev/createFixture.mjs writes
  { ignores: ["dev/fixtures/**"] },
  jestConfig,
  {
    ...typescriptConfig,
    languageOptions: {
      ...typescriptConfig.languageOptions,
      parserOptions: {
        project: "./tsconfig.eslint.json",
      },
    },
  },
  reactConfig,
  reactHooksConfig,
  {
    files: ["**/*.tsx", "**/*.ts"],
    rules: {
      "react/prop-types": "off",
    },
  },
  createBrowserConfig(
    "The graph runs only in browsers; the host passes what it needs through the contract."
  ),
  // A spec mocks a module by its "@/" path
  createAliasMockConfig(["src/**/*.spec.{ts,tsx}"]),
  // Every file keeps the host out and imports other folders through the alias
  createComponentImportsConfig(["src/**/*.{ts,tsx}"]),
  // The harness reaches no other package by a relative path
  {
    files: ["dev/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [HARNESS_IMPORT_PATTERN] },
      ],
    },
  },
  // The specs of components also leave the queries and the events to the page object. It replaces the import limits above in these files, so it comes after them
  createComponentSpecConfig(COMPONENT_SPECS, ["InSession"]),
  // A component file exports its component and nothing else
  createComponentFileConfig(["src/{app,shared,domains}/**/[A-Z]*.tsx"]),
  // A barrel only re-exports the public API of its element
  createBarrelConfig(["src/{app,shared,domains}/**/index.ts"]),
  // The Playwright files never wait with a fixed wait, on a selector or on the network
  createFixedWaitConfig(PLAYWRIGHT_FILES),
  // The package's own layering, enforced with the workspace eslint-plugin-boundaries
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: {
      boundaries,
    },
    settings: {
      "boundaries/elements": ELEMENTS,
      "boundaries/files": FILES,
      // The workspace packages resolve to their folders outside node_modules, so checkUnknownLocals would report them as unknown local files
      "boundaries/flag-as-external": {
        customSourcePatterns: ["@boundaries/**"],
      },
    },
    rules: {
      ...boundaries.configs.recommended.rules,
      // Every source file belongs to an element or a file category, so a new folder is classified before it is used
      "boundaries/no-unknown-files": [2],
      "boundaries/dependencies": [
        2,
        {
          default: "disallow",
          // A relative import out of src/, such as one into the website, reaches no element, and is reported instead of skipped
          checkUnknownLocals: true,
          // External and core modules are checked too: each layer lists the packages it may use
          checkAllOrigins: true,
          // An import of a file of the same element is checked too, since a page object or a mock must stay out of production code
          checkInternals: true,
          policies: POLICIES,
        },
      ],
    },
  },
];
