import js from "@eslint/js";
import json from "@eslint/json";
import markdown from "@eslint/markdown";
// eslint-disable-next-line import/no-unresolved
import typescriptEslintPlugin from "@typescript-eslint/eslint-plugin";
// eslint-disable-next-line import/no-unresolved
import typescriptParser from "@typescript-eslint/parser";
import eslintConfigPrettier from "eslint-config-prettier";
import importPlugin from "eslint-plugin-import";
import pluginJest from "eslint-plugin-jest";
// eslint-disable-next-line import/no-unresolved
import jsdoc from "eslint-plugin-jsdoc";
import prettier from "eslint-plugin-prettier";
import eslintPluginPrettierRecommended from "eslint-plugin-prettier/recommended";
import reactPlugin from "eslint-plugin-react";
import reactHooksPlugin from "eslint-plugin-react-hooks";
import sonarjs from "eslint-plugin-sonarjs";
import globals from "globals";

export const jestConfig = {
  files: [
    "**/*.spec.js",
    "**/*.test.js",
    "**/*.spec.ts",
    "**/*.test.ts",
    "**/*.spec.tsx",
    "**/*.test.tsx",
  ],
  plugins: {
    jest: pluginJest,
  },
  ...pluginJest.configs["flat/recommended"],
  languageOptions: {
    globals: pluginJest.environments.globals.globals,
  },
  rules: {
    ...pluginJest.configs["flat/all"].rules,
    "jest/no-disabled-tests": "error",
    "jest/no-focused-tests": "error",
    "jest/no-identical-title": "error",
    "jest/prefer-to-have-length": "error",
    "jest/valid-expect": "error",
    "jest/prefer-strict-equal": [0],
    "jest/prefer-importing-jest-globals": [0],
    "jest/prefer-expect-assertions": [0],
    "jest/no-hooks": [0],
    "jest/prefer-called-with": [0],
    "jest/require-to-throw-message": [0],
    "jest/unbound-method": [0],
    "jest/prefer-lowercase-title": [2, { ignoreTopLevelDescribe: true }],
    "jest/consistent-test-it": [2, { fn: "it" }],
  },
};

export const ignores = {
  ignores: [
    "**/node_modules/**",
    ".husky/**",
    "pnpm-lock.yaml",
    "**/dist/**",
    "**/dist-playwright/**",
    "build/**",
    "reports/**",
    ".stryker-tmp/**",
  ],
};

export const jsonConfig = {
  files: ["**/*.json"],
  ignores: ["nx.json", "**/project.json"],
  language: "json/json",
  plugins: {
    json,
  },
  rules: {
    "json/no-duplicate-keys": "error",
    "json/no-empty-keys": "error",
  },
};

export const jsoncConfig = {
  files: ["**/*.jsonc", "nx.json", "**/project.json"],
  language: "json/jsonc",
  plugins: {
    json,
  },
  rules: {
    "json/no-duplicate-keys": "error",
    "json/no-empty-keys": "error",
  },
};

export const markdownConfig = {
  files: ["**/*.md"],
  plugins: {
    markdown,
  },
  language: "markdown/commonmark",
  rules: {
    "markdown/no-html": [0],
  },
};

export const jsBaseConfig = {
  files: ["**/*.js", "**/*.cjs", "**/*.mjs", "**/*.jsx", "**/*.ts", "**/*.tsx"],
  plugins: {
    prettier,
    import: importPlugin,
  },
  languageOptions: {
    ecmaVersion: "latest",
    sourceType: "module",
    globals: {
      ...globals.node,
    },
  },
  rules: {
    ...importPlugin.flatConfigs.recommended.rules,
    ...importPlugin.flatConfigs["typescript"].rules,
    ...js.configs.recommended.rules,
    ...eslintConfigPrettier.rules,
    ...eslintPluginPrettierRecommended.rules,
    camelcase: [2, { properties: "never" }],
    "no-redeclare": [2],
    "no-console": [2, { allow: ["warn", "error"] }],
    "no-shadow": [2, { builtinGlobals: true, hoist: "all" }],
    "no-undef": [2],
    "no-unused-vars": [
      2,
      {
        vars: "all",
        args: "after-used",
        ignoreRestSiblings: false,
        argsIgnorePattern: "^_",
        varsIgnorePattern: "^_",
      },
    ],
    "import/no-named-as-default-member": [2],
    "import/no-named-as-default": [2],
    "import/no-namespace": [
      "error",
      {
        allowComputed: false,
      },
    ],
    "import/no-unresolved": [2],
    "import/order": [
      2,
      {
        groups: [
          "builtin",
          "external",
          "internal",
          "parent",
          "sibling",
          "index",
        ],
        "newlines-between": "always",
        alphabetize: {
          order:
            "asc" /* sort in ascending order. Options: ['ignore', 'asc', 'desc'] */,
          caseInsensitive: true /* ignore case. Options: [true, false] */,
        },
      },
    ],
    "import/extensions": [2, "never"],
    "prettier/prettier": [
      2,
      {
        trailingComma: "es5",
      },
    ],
  },
};

export const jsdocConfig = {
  files: ["**/*.js", "**/*.cjs", "**/*.mjs", "**/*.jsx", "**/*.ts", "**/*.tsx"],
  plugins: {
    jsdoc,
  },
  rules: {
    "jsdoc/check-param-names": [2],
    "jsdoc/require-param": [2],
  },
};

export const commonJsConfig = {
  files: ["**/*.cjs"],
  languageOptions: {
    ecmaVersion: "latest",
    sourceType: "commonjs",
  },
};

export const typescriptConfig = {
  files: ["**/*.ts", "**/*.tsx"],
  languageOptions: {
    parser: typescriptParser,
    parserOptions: {
      projectService: true,
    },
  },
  plugins: {
    "@typescript-eslint": typescriptEslintPlugin,
  },
  rules: {
    ...typescriptEslintPlugin.configs?.recommended?.rules,
    "no-redeclare": 0,
    "@typescript-eslint/no-redeclare": 2,
    "no-unused-vars": 0,
    "@typescript-eslint/no-unused-vars": [
      2,
      {
        vars: "all",
        args: "after-used",
        ignoreRestSiblings: false,
        argsIgnorePattern: "^_",
        varsIgnorePattern: "^_",
      },
    ],
    "@typescript-eslint/no-unused-expressions": [
      1,
      { allowShortCircuit: true, allowTernary: true },
    ],
    "@typescript-eslint/consistent-type-imports": [
      2,
      {
        prefer: "type-imports",
        disallowTypeAnnotations: true,
        fixStyle: "separate-type-imports",
      },
    ],
    "@typescript-eslint/consistent-type-definitions": [2, "type"],
    "@typescript-eslint/naming-convention": [
      2,
      {
        selector: "interface",
        format: null,
        custom: { regex: "^I[A-Z]", match: false },
      },
    ],
  },
  settings: {
    "import/resolver": {
      typescript: {
        extensions: [".ts", ".tsx"],
        alwaysTryTypes: true,
      },
      node: true,
    },
  },
};

export const disableExtensionsInEslintConfig = {
  files: ["eslint.config.js", "eslint.config.cjs", "eslint.config.mjs"],
  rules: {
    "import/extensions": [0],
  },
};

export const reactConfig = {
  files: ["**/*.{jsx,mjsx,ts,tsx,mtsx}"],
  ...reactPlugin.configs.flat.recommended,
  languageOptions: {
    ...reactPlugin.configs.flat.recommended.languageOptions,
    globals: {
      ...globals.browser,
    },
  },
  settings: {
    react: {
      version: "detect",
    },
  },
  rules: {
    ...reactPlugin.configs.flat.recommended.rules,
    "react/react-in-jsx-scope": [0],
  },
};

export const reactHooksConfig = {
  files: ["**/*.{jsx,mjsx,ts,tsx,mtsx}"],
  ...reactHooksPlugin.configs.flat.recommended,
};

const NODE_GLOBALS = [
  "process",
  "require",
  "Buffer",
  "global",
  "__dirname",
  "__filename",
  "clearImmediate",
  "exports",
  "module",
  "setImmediate",
];

/**
 * Returns the config of the sources of a package that runs in browsers, which forbids the Node.js globals because browsers do not define them.
 * @param {string} hint What to do instead of reading the global, appended to the error message.
 * @returns {object} The config.
 */
export function createBrowserConfig(hint) {
  return {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/*.spec.{ts,tsx}"],
    rules: {
      "no-restricted-globals": [
        "error",
        ...NODE_GLOBALS.map((name) => ({
          name,
          message: `It is not defined in browsers. ${hint}`,
        })),
      ],
    },
  };
}

// A fixed wait or a wait on a selector or on the network makes a spec slow or flaky: a Playwright page object waits for what it needs with a web-first assertion on a locator, `locator.waitFor()` or `expect.poll`
const FIXED_WAIT_MESSAGE =
  "Wait with a web-first assertion on a locator, locator.waitFor() or expect.poll, never with a fixed wait, a selector or the network.";

// The timers of the page or of Node.js, which sleep for a fixed time when a promise wraps them: a call of the global function, a call of it as a member of `window`, `globalThis` or `global`, and an import of a module of Node.js that exports them, by a string. The guard reads names, so an alias, a destructured or computed member or `.call` passes it
const TIMER_FUNCTIONS = "/^(setTimeout|setInterval)$/";
const TIMER_MODULES = "/^(node:)?timers(\\/promises)?$/";

const FIXED_WAIT_SYNTAX = [
  "Literal[value='networkidle']",
  "TemplateElement[value.cooked='networkidle']",
  `CallExpression[callee.name=${TIMER_FUNCTIONS}]`,
  `CallExpression[callee.object.name=/^(window|globalThis|global)$/][callee.property.name=${TIMER_FUNCTIONS}]`,
  `ImportDeclaration[source.value=${TIMER_MODULES}]`,
  `ExportNamedDeclaration[source.value=${TIMER_MODULES}]`,
  `ExportAllDeclaration[source.value=${TIMER_MODULES}]`,
  `ImportExpression[source.value=${TIMER_MODULES}]`,
  `CallExpression[callee.name='require'][arguments.0.value=${TIMER_MODULES}]`,
];

/**
 * Returns the config of the Playwright files that never wait with a fixed wait (`waitForTimeout`, `setTimeout`, `setInterval` and the `timers` modules of Node.js), on a selector or a function (`waitForSelector`, `waitForFunction`) or on the network (the `networkidle` load state).
 * @param {string[]} files The globs of the Playwright files.
 * @param {{ selector: string, message: string }[]} [extraRestrictedSyntax] More `no-restricted-syntax` entries for the same files. A later config object replaces the options of a rule instead of merging them, so a config that restricts more syntax in some of these files passes its entries here, to a call of its own for those files.
 * @returns {object} The config.
 */
export function createFixedWaitConfig(files, extraRestrictedSyntax = []) {
  return {
    files,
    rules: {
      "no-restricted-properties": [
        "error",
        ...["waitForTimeout", "waitForSelector", "waitForFunction"].map(
          (property) => ({ property, message: FIXED_WAIT_MESSAGE })
        ),
      ],
      "no-restricted-syntax": [
        "error",
        ...FIXED_WAIT_SYNTAX.map((selector) => ({
          selector,
          message: FIXED_WAIT_MESSAGE,
        })),
        ...extraRestrictedSyntax,
      ],
    },
  };
}

// The guards of the packages of React components. A later config object replaces the options of a rule instead of merging them, so each guard has its own config, and the import patterns that several files share come from one constant

// The host owns the page, so a component never imports from one
const HOST_IMPORT_PATTERN = {
  group: [
    "@docusaurus/*",
    "@theme/*",
    "@theme-original/*",
    "@theme-init/*",
    "@generated/*",
    "@site/*",
    "infima",
    "infima/*",
  ],
  message:
    "The package is host-agnostic: its components receive what they need through their props.",
};

// An import of another folder goes through the "@/" alias, which names the element, so a move updates one path
const PARENT_IMPORT_PATTERN = {
  group: ["..", "../*"],
  message:
    'Import another folder through the "@/" alias. A file of the same folder is imported as "./name".',
};

const COMPONENT_IMPORT_PATTERNS = [HOST_IMPORT_PATTERN, PARENT_IMPORT_PATTERN];

/**
 * Returns the config of the sources of a package of React components, which never import from a host (Docusaurus, its theme and its aliases, or Infima) and import another folder through the `@/` alias of `src/`, never by a parent path.
 * @param {string[]} files The globs of the sources.
 * @returns {object} The config.
 */
export function createComponentImportsConfig(files) {
  return {
    files,
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: COMPONENT_IMPORT_PATTERNS },
      ],
    },
  };
}

/**
 * Returns the config of the component files, which export their component and nothing else: the props type and the constants live in sibling files, so that the component can be imported without them.
 * @param {string[]} files The globs of the component files. The specs and the mocks that they match are left out.
 * @returns {object} The config.
 */
export function createComponentFileConfig(files) {
  return {
    files,
    ignores: ["**/*.spec.tsx", "**/*.mock.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...[
          "ExportNamedDeclaration ~ ExportNamedDeclaration",
          "ExportDefaultDeclaration",
          "ExportAllDeclaration",
          "ExportNamedDeclaration[exportKind='type']",
          "ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > Identifier.id[name!=/^[A-Z]/]",
          "ExportNamedDeclaration > FunctionDeclaration > Identifier.id[name!=/^[A-Z]/]",
          "ExportNamedDeclaration > ClassDeclaration > Identifier.id[name!=/^[A-Z]/]",
          "ExportNamedDeclaration > ExportSpecifier[exported.name!=/^[A-Z]/]",
        ].map((selector) => ({
          selector,
          message:
            "A component file exports only its component, named as the file. Props types go to <Name>.types.ts, constants to <Name>.constants.ts, and other components to their own element.",
        })),
      ],
    },
  };
}

/**
 * Returns the config of the barrels, which only re-export the public API of their element: no logic, no `export *`, no import.
 * @param {string[]} files The globs of the barrels.
 * @returns {object} The config.
 */
export function createBarrelConfig(files) {
  return {
    files,
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program > :not(ExportNamedDeclaration[source])",
          message:
            'A barrel only re-exports named bindings of its element: export { X } from "./X". No logic, no `export *`.',
        },
      ],
    },
  };
}

const PAGE_OBJECT_MESSAGE =
  "Query and act through the page object of the component.";

/**
 * Returns the config of the specs of components, which query and act only through page objects: they never import `screen`, `within` or `fireEvent`, never take `container` or a query from a render, and never call `document.querySelector`. It replaces the options of `createComponentImportsConfig` in these files, so it holds its import limits too and goes after it.
 * @param {{ files: string[], ignores: string[] }} specs The globs of the specs of components, and those of the specs they match that render no component: these drive probe components, or none, so they query the DOM as they need.
 * @param {string[]} [extraRenderVariants] What follows `render` in the names of the render functions of the package, besides `render` and `renderInRoot`, such as `InSession` for `renderInSession`.
 * @returns {object} The config.
 */
export function createComponentSpecConfig(specs, extraRenderVariants = []) {
  const renderVariants = ["InRoot", ...extraRenderVariants].join("|");

  return {
    ...specs,
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: COMPONENT_IMPORT_PATTERNS,
          paths: ["@testing-library/react", "@testing-library/dom"].map(
            (name) => ({
              name,
              importNames: ["screen", "within", "fireEvent"],
              message: PAGE_OBJECT_MESSAGE,
            })
          ),
        },
      ],
      "no-restricted-syntax": [
        "error",
        ...[
          `VariableDeclarator[init.callee.name=/^render(${renderVariants})?$/] > ObjectPattern > Property[key.name=/^(container|(get|query|find)(All)?By.*)$/]`,
          "CallExpression[callee.object.name='document'][callee.property.name=/^querySelector/]",
        ].map((selector) => ({ selector, message: PAGE_OBJECT_MESSAGE })),
      ],
    },
  };
}

/**
 * Returns the config of the specs that mock a module by its `@/` path. It turns off `jest/valid-mock-module-path`, which resolves a mocked module only as a relative path or a package, so it cannot follow the alias that the `jest.config.cjs` of the package maps.
 * @param {string[]} files The globs of the specs.
 * @returns {object} The config.
 */
export function createAliasMockConfig(files) {
  return {
    files,
    rules: {
      "jest/valid-mock-module-path": "off",
    },
  };
}

// Rules of the sonarjs recommended config that the "Sonar way comprehensive" profile of the SonarCloud projects does not run
const SONARJS_RULES_NOT_IN_SONARCLOUD = [
  "argument-type",
  "array-callback-without-return",
  "avoid-mutating-nested-properties-of-shallow-clones",
  "different-types-comparison",
  "function-return-type",
  "future-reserved-words",
  "in-operator-type-error",
  "inconsistent-function-call",
  "no-extra-arguments",
  "no-implicit-global",
  "no-trivial-assertions",
  "no-unused-vars",
  "null-dereference",
  "prefer-native-axios-alternative",
  "prefer-native-jquery-alternative",
  "prefer-single-boolean-return",
  "super-linear-regex",
  "table-header-reference",
  "updated-const-var",
];

// Rules whose findings are intentional here and are accepted in SonarCloud instead: the packages read their own deprecated APIs to support legacy configurations, keep deprecated type aliases public, and mark pending work with TODO comments
const SONARJS_RULES_ACCEPTED_IN_SONARCLOUD = [
  "deprecation",
  "redundant-type-aliases",
  "todo-tag",
];

/**
 * The rules of SonarCloud that eslint-plugin-sonarjs implements, so that lint reports their issues before the analysis does.
 */
export const sonarjsConfig = {
  files: ["**/*.js", "**/*.cjs", "**/*.mjs", "**/*.jsx", "**/*.ts", "**/*.tsx"],
  ...sonarjs.configs.recommended,
  rules: {
    ...sonarjs.configs.recommended.rules,
    ...Object.fromEntries(
      [
        ...SONARJS_RULES_NOT_IN_SONARCLOUD,
        ...SONARJS_RULES_ACCEPTED_IN_SONARCLOUD,
      ].map((rule) => [`sonarjs/${rule}`, 0])
    ),
  },
};

export const defaultConfigWithoutTypescript = [
  ignores,
  jsonConfig,
  jsoncConfig,
  markdownConfig,
  jsBaseConfig,
  jsdocConfig,
  commonJsConfig,
  disableExtensionsInEslintConfig,
  sonarjsConfig,
];

export default [...defaultConfigWithoutTypescript, typescriptConfig];
