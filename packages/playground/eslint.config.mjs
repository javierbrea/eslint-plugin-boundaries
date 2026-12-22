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
} from "../../support/eslint-config/index.js";

// -----------------------------------------------------------------------------
// Layers of src/. Domains organize the code by concept, then by layer; `shared` holds what no domain owns. The element types below are named after the layer, so the same type applies under `shared/` and under `domains/<domain>/`
// -----------------------------------------------------------------------------

// Presentational layers: they render, they never read the store
const UI_TYPES = [
  "ui-helper",
  "ui-context",
  "ui-atom",
  "ui-molecule",
  "ui-organism",
  "ui-template",
  "ui-provider",
];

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
  // The host contract depends on nothing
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
  // The Playground component, which assembles the shell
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
  // The second entry of the package, `@boundaries/playground/share`, which the docs also run in Node.js
  { pattern: "src/share.ts", category: "share-entry" },
  // The script of a worker, which runs in its own thread: only the URL of the factory that creates the worker names it
  { pattern: "src/**/*.worker.ts", category: "worker-entry" },
  // The code that answers the requests of the evaluation worker, which runs in the worker
  {
    pattern: "src/domains/evaluation/helpers/evaluator/serveEvaluations.ts",
    category: "worker-handler",
  },
  { pattern: "src/**/*.spec.{ts,tsx}", category: "test" },
  // Page objects, the only code that knows how a component is queried and driven in a test
  { pattern: "src/**/*.pom.ts", category: "pom" },
  { pattern: "src/**/*.mock.{ts,tsx}", category: "mock" },
  { pattern: "src/**/*.constants.ts", category: "constants" },
  // The Playwright page objects, every `*.playwright.ts` file, as the builds, the coverage and the wait guards take them. They run in Node.js, inside the Playwright runner, and form their own family beside the jsdom page objects
  { pattern: "src/**/*.playwright.ts", category: "playwright" },
  // The third entry of the package, `@boundaries/playground/playwright`, which exports that family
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

const externalModule = (source) => ({
  module: { origin: "external", source },
});

// Importers of the types of a layer, selected by the folder of the element
const elementNamed = (domainName, names, types = UI_TYPES) => ({
  element: { type: types, captured: { domain: domainName, name: names } },
});

// The engine, which imports the evaluation packages: only the worker may take a value from it
const ENGINE = elementNamed("evaluation", "engine", "helper");

// The entry of the engine
const ENGINE_ENTRY = {
  element: { ...ENGINE.element, fileInternalPath: "index.ts" },
  file: { categories: "entry" },
};

// The types that the matrix lets import a helper, which may take `tokenizeConfig` from the engine
const HELPER_IMPORTERS = Object.keys(LAYER_TARGETS).filter((type) =>
  LAYER_TARGETS[type].includes("helper")
);

// An entry of @boundaries/ui-kit, by its internal path, which is null for the main one. A selector with the source alone matches them all
const uiKitEntry = (internalPath) => ({
  module: { origin: "external", source: "@boundaries/ui-kit", internalPath },
});

const UI_KIT = uiKitEntry(null);
const UI_KIT_TESTING = uiKitEntry("testing");
const UI_KIT_PLAYWRIGHT = uiKitEntry("playwright");

// The molecules of @boundaries/ui-kit. Add here each new molecule of packages/ui-kit/src/molecules, or the atoms of the playground can import it
const UI_KIT_MOLECULES = ["CloseButton", "CopyButton", "Disclosure", "Note"];

// Its providers. Add here each new provider of packages/ui-kit/src/providers, or every ui layer above ui-context can import it
const UI_KIT_PROVIDERS = ["ThemeRoot"];

// A component and the types named after it, such as NoteProps
const withTypes = (component) => `${component}*`;

// What the layers may not take from @boundaries/ui-kit. The package has one entry, so the limits that its own layers would set go by name
const UI_KIT_LIMITS = [
  {
    types: ["ui-helper", "ui-context"],
    // Any name but a constant, a function or a type of the tones, which are all that the helpers of the package export. A component and its types are left out without naming them, so a new one is denied from the start
    specifiers: "!(+([A-Z_])|[a-z]*|?(State)Tone)",
    message:
      "A ui-helper or a ui-context takes from @boundaries/ui-kit only its constants, its functions and the types of its tones, never a component or its types. Render the component in ui/atoms or above, and let the helper return the facts it needs. A new type of a helper of the package is added to UI_KIT_LIMITS in eslint.config.mjs",
  },
  {
    types: ["ui-atom"],
    specifiers: UI_KIT_MOLECULES.map(withTypes),
    message: `An atom composes no molecule, and these are molecules of @boundaries/ui-kit: ${UI_KIT_MOLECULES.join(", ")}. Move the component to ui/molecules, the sub-layer its imports put it in`,
  },
  {
    types: UI_TYPES.filter((type) => type !== "ui-provider"),
    specifiers: UI_KIT_PROVIDERS.map(withTypes),
    message: `Only the app, a module or a ui-provider mounts a provider of @boundaries/ui-kit (${UI_KIT_PROVIDERS.join(", ")}). The other components render inside it`,
  },
];

// The Playwright page objects, and the entry that exports them. Every dependency has a module with one of these three origins, so the selector matches any dependency, which the layer matrix of the element that holds the file would otherwise allow, such as React or a component
const PLAYWRIGHT_CATEGORIES = ["playwright", "playwright-entry"];
const PLAYWRIGHT_ANYTHING = {
  to: { module: { origin: ["local", "external", "core"] } },
};

// The modules that only Playwright files import: the test runner and the page objects of the ui-kit with the base of them all
const PLAYWRIGHT_MODULES = [
  externalModule("@playwright/test"),
  UI_KIT_PLAYWRIGHT,
];

const ENGINE_MESSAGE =
  "Only serveEvaluations, which runs in the worker, creates an engine: the page asks the evaluator of the store for evaluations, and takes from the engine only its types, with import type, and tokenizeConfig, so that the packages that evaluate, such as @boundaries/analysis, stay out of its chunk";

const POLICIES = [
  // An element may always import itself. Restrictions on test, page object and mock files come after and override this
  { allow: { dependency: { relationship: { to: "internal" } } } },

  // The matrix of layers: each type imports only the entries of the types it lists
  ...Object.entries(LAYER_TARGETS).map(([type, targets]) => ({
    from: { element: { type } },
    allow: { to: entryOf(targets) },
  })),

  // The package entry only exposes the component, the contract and the static data (the examples)
  {
    from: { file: { categories: "package-entry" } },
    allow: { to: entryOf(["app", "contract", "data"]) },
  },

  // The share entry loads in Node.js, where the docs compute a link while they render: it only reaches helpers, so that it never loads React, MUI or a component
  {
    from: { file: { categories: "share-entry" } },
    allow: { to: entryOf("helper") },
  },

  // External modules: each one belongs to the layers that need it, so a helper stays free of React and only the engine knows the evaluation packages
  {
    from: { element: { type: REACT_TYPES } },
    allow: { to: { module: { origin: "external", source: "react" } } },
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
  // The theme and the components that no domain owns, for the layers that render or style. The limits of UI_KIT_LIMITS match the names of an import, and a namespace import, a dynamic import and `export *` have none and a re-export has only its new ones, so the package is imported by name. The entry for the tests is denied here, before the policy of the test code, which allows it
  {
    disallow: { to: UI_KIT },
    message:
      "Only a module, a ui layer or the app imports @boundaries/ui-kit, and by name, with import { X } or import type { X }: never as a namespace, with import() or in a re-export",
  },
  {
    from: { element: { type: ["module", ...UI_TYPES, "app"] } },
    allow: {
      to: UI_KIT,
      dependency: { nodeKind: "import", specifiers: "*" },
    },
  },
  ...UI_KIT_LIMITS.map(({ types, specifiers, message }) => ({
    from: { element: { type: types } },
    disallow: { to: UI_KIT, dependency: { specifiers } },
    message,
  })),
  {
    disallow: { to: UI_KIT_TESTING },
    message:
      "Only specs, page objects, mocks and shared/testing import @boundaries/ui-kit/testing. Production code imports @boundaries/ui-kit",
  },
  {
    from: elementNamed("project", ["ProjectTree", "ProjectTreeItem"]),
    allow: { to: externalModule("@mui/x-tree-view") },
  },
  {
    from: elementNamed("config", [
      "ConfigEditor",
      "editorDiagnostics",
      "editorTheme",
      "editorHighlight",
      "ConfigEditorSnapshotContext",
    ]),
    allow: {
      to: externalModule([
        "@codemirror/*",
        "codemirror-json5",
        "@lezer/highlight",
      ]),
    },
  },
  {
    from: elementNamed("shell", "ShellRegions"),
    allow: { to: externalModule("react-resizable-panels") },
  },
  {
    from: elementNamed("evaluation", "engine", "helper"),
    allow: {
      to: externalModule([
        "@boundaries/analysis",
        "@boundaries/config",
        "@humanwhocodes/momoa",
      ]),
    },
  },
  {
    from: elementNamed("share", "sketchHash", "helper"),
    allow: { to: externalModule("fflate") },
  },
  // Test code and its support may import any external module, such as the testing library
  {
    from: [
      { file: { categories: ["test", "pom", "mock"] } },
      { element: { type: "testing" } },
    ],
    allow: { to: { module: { origin: "external" } } },
  },
  // Except a mock and a file of shared/testing, which take from the ui-kit its test support, and never the page object of a component or a constant. The names are the ones allowed, so a new page object is denied from the start. Only names are checked: a namespace import, a dynamic import and `export *` have none, so they pass
  {
    from: [{ file: { categories: "mock" } }, { element: { type: "testing" } }],
    disallow: {
      to: UI_KIT_TESTING,
      dependency: {
        specifiers: "!(Pom|FixturePom|PomOptions|OWN_CLASS|renderInRoot|get*)",
      },
    },
    message:
      "A mock or a file of shared/testing takes from @boundaries/ui-kit/testing only the test support, never the page object of a component or a constant",
  },
  // A spec or a page object of shared/testing is one like any other, so it takes the page objects and the constants too
  {
    from: { file: { categories: ["test", "pom"] } },
    allow: { to: UI_KIT_TESTING },
  },
  // And except a page object, which takes nothing from the main entry of the ui-kit, whatever the layer of its element may import
  {
    from: { file: { categories: "pom" } },
    disallow: { to: UI_KIT },
    message:
      "A page object composes page objects, constants and the testing support, and takes those of the ui-kit from @boundaries/ui-kit/testing. It never imports @boundaries/ui-kit, which holds the components",
  },

  // Only the worker creates an engine, so that the evaluation packages load in the worker and never in the page, which asks the evaluator instead. A value of the engine is denied whatever the syntax that brings it (a dynamic import, a namespace import, a re-export), except a named import of `tokenizeConfig` alone, which loads none of them; its types are allowed. These policies come before the ones of test support, which override them, and reopen nothing that the matrix denies
  {
    disallow: { to: ENGINE, dependency: { kind: "value" } },
    message: ENGINE_MESSAGE,
  },
  {
    from: { element: { type: HELPER_IMPORTERS } },
    allow: {
      to: ENGINE_ENTRY,
      dependency: {
        kind: "value",
        nodeKind: "import",
        specifiers: "tokenizeConfig",
      },
    },
  },
  {
    disallow: {
      to: ENGINE,
      dependency: { kind: "value", specifiers: "!tokenizeConfig" },
    },
    message: ENGINE_MESSAGE,
  },
  // The engine itself, which defines it, and the code that the worker runs
  {
    allow: { to: ENGINE, dependency: { relationship: { to: "internal" } } },
  },
  {
    from: { file: { categories: "worker-handler" } },
    allow: { to: ENGINE_ENTRY },
  },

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
    disallow: PLAYWRIGHT_ANYTHING,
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
    disallow: { to: { file: { categories: "worker-handler" } } },
    message:
      "serveEvaluations runs in the worker and creates an engine: only the script of the worker imports it",
  },
  {
    from: { file: { categories: "worker-entry" } },
    allow: { to: { file: { categories: "worker-handler" } } },
  },

  // A spec may import the entry of any element, which includes the testing support, the page objects, constants and mocks that it drives, by file, the share entry, which its own spec proves in Node.js, and the script of a worker and the code it runs, which their own specs run
  {
    from: { file: { categories: "test" } },
    allow: {
      to: [
        entryOf(ELEMENT_TYPES),
        {
          file: {
            categories: [
              "pom",
              "constants",
              "mock",
              "share-entry",
              "worker-entry",
              "worker-handler",
            ],
          },
        },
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

  // Domains organize the code, they do not isolate it, except for these three limits. They come last, so that no allowance above reopens them
  {
    from: { element: { captured: { scope: "shared" } } },
    disallow: { to: { element: { captured: { domain: "*" } } } },
    message:
      "shared never depends on a domain: it knows no concept of the playground",
  },
  {
    from: { element: { captured: { domain: "!shell" } } },
    disallow: { to: { element: { captured: { domain: "shell" } } } },
    message:
      "Only the app and the shell domain depend on the shell, which places the panes of the other domains",
  },
  {
    from: { element: { captured: { domain: "session" } } },
    disallow: {
      to: {
        element: { captured: { domain: "!(session|project|evaluation)" } },
      },
    },
    message:
      "The session domain depends on no other domain than project and evaluation, so that every other domain can depend on it",
  },
  {
    from: { element: { captured: { domain: "session" } } },
    disallow: {
      to: {
        element: {
          type: "!helper",
          captured: { domain: ["project", "evaluation"] },
        },
      },
    },
    message:
      "The session domain depends only on the helpers of project and evaluation",
  },
];

// -----------------------------------------------------------------------------
// Syntax guards. The ones that every package of components shares come from support/eslint-config; what follows is what only the playground has
// -----------------------------------------------------------------------------

// The harness stands in for a host: it takes the playground from "../src" and what a host provides, such as the tokens and the fonts, from workspace packages, never from a file of another package
const HARNESS_IMPORT_PATTERN = {
  group: ["../../*"],
  message:
    'The harness imports the playground from "../src" and another package by its name, as a host does, never by a relative path.',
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
    "The playground runs only in browsers; the host passes what it needs through the contract."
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
