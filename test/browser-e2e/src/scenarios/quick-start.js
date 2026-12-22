/**
 * The settings of the quick-start guide of the docs.
 */
export const QUICK_START_SETTINGS = {
  "boundaries/elements": [
    { type: "helper", pattern: "helpers/*" },
    { type: "component", pattern: "components/*/*" },
    { type: "module", pattern: "modules/*" },
  ],
  "boundaries/files": [
    { pattern: "**/*.spec.js", category: "test" },
    { pattern: "**/*.css", category: "style" },
  ],
};

/**
 * The dependencies rule of the last step of the quick-start guide of the docs, without the predefined rules of the plugin that the guide spreads first.
 */
export const QUICK_START_RULES = {
  "boundaries/dependencies": [
    2,
    {
      default: "disallow",
      policies: [
        {
          from: { element: { type: "component" } },
          allow: { to: { element: { type: "helper" } } },
        },
        {
          from: { element: { type: "module" } },
          allow: { to: { element: { types: ["component", "helper"] } } },
        },
        {
          disallow: { to: { file: { categories: "test" } } },
        },
      ],
    },
  ],
};

/**
 * Files of a project that the quick-start configuration classifies: one of each element type, a test, a style and a file outside every element.
 */
export const QUICK_START_FILES = [
  "src/helpers/format/index.js",
  "src/components/atoms/Button/index.js",
  "src/components/atoms/Button/Button.spec.js",
  "src/components/atoms/Button/Button.css",
  "src/modules/checkout/index.js",
  "src/index.js",
];

const [HELPER, BUTTON, BUTTON_SPEC, BUTTON_STYLE, CHECKOUT, INDEX] =
  QUICK_START_FILES;

/**
 * The dependencies of the files of the quick-start example: file and external targets, every syntax, and one dependency for each verdict of the rule.
 * @type {import("@boundaries/analysis").ProjectDependency[]}
 */
export const QUICK_START_DEPENDENCIES = [
  {
    from: HELPER,
    target: { kind: "file", path: BUTTON },
    syntax: "import",
    importKind: "value",
    specifiers: [{ kind: "named", name: "Button" }],
    source: "../../components/atoms/Button",
  },
  {
    from: BUTTON,
    target: { kind: "file", path: HELPER },
    syntax: "import",
    importKind: "value",
    specifiers: [{ kind: "default", name: "default", alias: "format" }],
    source: "../../../helpers/format",
  },
  {
    from: BUTTON,
    target: { kind: "file", path: BUTTON_STYLE },
    syntax: "import",
    importKind: "value",
    specifiers: [],
    source: "./Button.css",
  },
  {
    from: BUTTON,
    target: { kind: "external", name: "react" },
    syntax: "import",
    importKind: "value",
    specifiers: [{ kind: "named", name: "useState" }],
    source: "react",
  },
  {
    from: CHECKOUT,
    target: { kind: "file", path: BUTTON },
    syntax: "export-from",
    importKind: "type",
    specifiers: [{ kind: "named", name: "Button", alias: "CheckoutButton" }],
    source: "../../components/atoms/Button",
  },
  {
    from: CHECKOUT,
    target: { kind: "file", path: BUTTON_SPEC },
    syntax: "require",
    importKind: "value",
    specifiers: [],
    source: "../../components/atoms/Button/Button.spec",
  },
  {
    from: CHECKOUT,
    target: { kind: "external", name: "node:fs" },
    syntax: "dynamic-import",
    importKind: "value",
    specifiers: [],
    source: "node:fs",
  },
  {
    from: INDEX,
    target: { kind: "file", path: CHECKOUT },
    syntax: "import",
    importKind: "value",
    specifiers: [{ kind: "namespace", name: "*", alias: "checkout" }],
    source: "./modules/checkout",
  },
];
