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
// Layers of src/, each one a folder of elements
// -----------------------------------------------------------------------------

// What each layer may import, always through the entry of the element. Presentational layers climb one step at a time: an atom composes nothing, a molecule composes atoms
const LAYER_TARGETS = {
  // Presentation logic without JSX: the theme, the tones
  helper: ["helper"],
  atom: ["helper"],
  molecule: ["helper", "atom"],
  // Mounts a capability around its children, so it may use any layer
  provider: ["helper", "atom", "molecule", "provider"],
};

// The layers that production code is made of
const LAYERS = Object.keys(LAYER_TARGETS);

// Every element type. `testing` is the support that specs and page objects share
const ELEMENT_TYPES = [...LAYERS, "testing"];

// -----------------------------------------------------------------------------
// Element and file descriptors
// -----------------------------------------------------------------------------

// Element patterns are anchored at the package root, so that a folder of the same name elsewhere is never taken for an element. `name` is always the folder of the element
const elementsOf = (type, folder) => ({
  type,
  pattern: `src/${folder}/*`,
  capture: ["name"],
  partialMatch: false,
});

const ELEMENTS = [
  elementsOf("helper", "helpers"),
  elementsOf("atom", "atoms"),
  elementsOf("molecule", "molecules"),
  elementsOf("provider", "providers"),
  elementsOf("testing", "testing"),
];

const FILES = [
  // The file that an element exposes to the others. Any index.ts matches, so policies also check `fileInternalPath`
  { pattern: "src/**/index.ts", category: "entry" },
  { pattern: "src/index.ts", category: "package-entry" },
  // The second entry of the package, `@boundaries/ui-kit/testing`, which the specs of the consumers import
  { pattern: "src/testing.ts", category: "testing-entry" },
  { pattern: "src/**/*.spec.{ts,tsx}", category: "test" },
  // Page objects, the only code that knows how a component is queried and driven in a test
  { pattern: "src/**/*.pom.ts", category: "pom" },
  { pattern: "src/**/*.mock.{ts,tsx}", category: "mock" },
  { pattern: "src/**/*.constants.ts", category: "constants" },
  // The Playwright page objects and their base, every `*.playwright.ts` file, as the builds, the coverage and the wait guards take them. They run in Node.js, inside the Playwright runner, and form their own family beside the jsdom page objects
  { pattern: "src/**/*.playwright.ts", category: "playwright" },
  // The third entry of the package, `@boundaries/ui-kit/playwright`, which exports that family
  { pattern: "src/playwright.ts", category: "playwright-entry" },
];

// -----------------------------------------------------------------------------
// Policies
// -----------------------------------------------------------------------------

// The entry of an element. `entry` matches any index.ts, and `fileInternalPath` keeps a nested one private to its element
const entryOf = (types) => ({
  element: { type: types, fileInternalPath: "index.ts" },
  file: { categories: "entry" },
});

const externalModule = (source) => ({
  module: { origin: "external", source },
});

// The Playwright page objects with their base, and the entry that exports them. Every dependency has a module with one of these three origins, so the selector matches any dependency, which the layer matrix of the element that holds the file would otherwise allow, such as React or a component
const PLAYWRIGHT_CATEGORIES = ["playwright", "playwright-entry"];
const PLAYWRIGHT_ANYTHING = {
  to: { module: { origin: ["local", "external", "core"] } },
};

const POLICIES = [
  // An element may always import itself. Restrictions on test, page object and mock files come after and override this
  { allow: { dependency: { relationship: { to: "internal" } } } },

  // The matrix of layers: each type imports only the entries of the types it lists
  ...Object.entries(LAYER_TARGETS).map(([type, targets]) => ({
    from: { element: { type } },
    allow: { to: entryOf(targets) },
  })),
  // Test support renders and reads whatever a spec needs
  {
    from: { element: { type: "testing" } },
    allow: { to: entryOf(ELEMENT_TYPES) },
  },

  // The package entry only exposes production code
  {
    from: { file: { categories: "package-entry" } },
    allow: { to: entryOf(LAYERS) },
  },

  // External modules: the ones that every layer may use, and the Emotion cache, which only the theme root creates
  {
    from: { element: { type: LAYERS } },
    allow: {
      to: externalModule([
        "react",
        "@mui/material",
        "@emotion/react",
        "@emotion/styled",
      ]),
    },
  },
  {
    from: { element: { type: "provider" } },
    allow: { to: externalModule("@emotion/cache") },
  },
  // Test code and its support may import any external module, such as the testing library
  {
    from: [
      { file: { categories: ["test", "pom", "mock"] } },
      { element: { type: "testing" } },
    ],
    allow: { to: { module: { origin: "external" } } },
  },

  // Test, page object and mock files are test support: nothing imports them unless a policy below allows it
  {
    disallow: { to: { file: { categories: "test" } } },
    message: "Do not import test files from source code",
  },
  {
    disallow: { to: { file: { categories: "pom" } } },
    message:
      "Only specs, other page objects and the ./testing entry import a page object. Production code never does",
  },
  {
    disallow: { to: { file: { categories: "mock" } } },
    message:
      "Only specs import a mock. Production code, page objects and the ./testing entry never do",
  },
  // The Playwright family runs in Node.js, in the Playwright runner, and never in a host or in jsdom: only its own files import it, and only its own files import @playwright/test. Each of its files imports only @playwright/test, the family and constants files, so that the build of the entry holds no React, MUI or component
  {
    disallow: { to: { file: { categories: PLAYWRIGHT_CATEGORIES } } },
    message:
      "Only the Playwright page objects and the ./playwright entry import a Playwright page object or the Playwright base. Production code, specs, jsdom page objects and mocks never do",
  },
  {
    disallow: { to: externalModule("@playwright/test") },
    message:
      "Only the Playwright page objects, the Playwright base and the ./playwright entry import @playwright/test: it runs in Node.js, in the Playwright runner",
  },
  {
    from: { file: { categories: PLAYWRIGHT_CATEGORIES } },
    disallow: PLAYWRIGHT_ANYTHING,
    message:
      "A Playwright page object imports only @playwright/test, other Playwright page objects, the Playwright base and constants files. The ./playwright entry imports only the page objects and the base. They load no React, MUI or component",
  },
  {
    from: { file: { categories: "playwright" } },
    allow: {
      to: [
        externalModule("@playwright/test"),
        { file: { categories: ["playwright", "constants"] } },
      ],
    },
  },
  {
    from: { file: { categories: "playwright-entry" } },
    allow: { to: { file: { categories: "playwright" } } },
  },

  // The testing entry exposes, by file, the page objects and the constants that the specs of a consumer read, and the testing support
  {
    from: { file: { categories: "testing-entry" } },
    allow: {
      to: [{ file: { categories: ["pom", "constants"] } }, entryOf("testing")],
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
];

// -----------------------------------------------------------------------------
// Syntax guards. The ones that every package of components shares come from support/eslint-config; what follows is what they apply to here
// -----------------------------------------------------------------------------

// Specs of components, which go through page objects. The specs of helpers render no component of the package, so they query the DOM as they need
const COMPONENT_SPECS = {
  files: ["src/**/*.spec.{ts,tsx}"],
  ignores: ["src/helpers/**", "src/testing/**"],
};

// The Playwright page objects, their base and the entry that exports them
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
    "The components run only in browsers; they receive what they need through their props."
  ),
  // A spec mocks a module by its "@/" path
  createAliasMockConfig(["src/**/*.spec.{ts,tsx}"]),
  // Every file keeps the host out and imports other folders through the alias
  createComponentImportsConfig(["src/**/*.{ts,tsx}"]),
  // The specs of components also leave the queries and the events to the page object. It replaces the import limits above in these files, so it comes after them
  createComponentSpecConfig(COMPONENT_SPECS),
  // A component file exports its component and nothing else
  createComponentFileConfig(["src/**/[A-Z]*.tsx"]),
  // A barrel only re-exports the public API of its element, and so do the entries of the package that hold no Playwright file
  createBarrelConfig(["src/**/index.ts", "src/testing.ts"]),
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
    },
    rules: {
      ...boundaries.configs.recommended.rules,
      // Every source file belongs to an element or a file category, so a new folder is classified before it is used
      "boundaries/no-unknown-files": [2],
      "boundaries/dependencies": [
        2,
        {
          default: "disallow",
          // A relative import out of src/, such as one into another package, reaches no element, and is reported instead of skipped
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
