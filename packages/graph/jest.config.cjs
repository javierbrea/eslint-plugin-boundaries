// For a detailed explanation regarding each configuration property, visit:
// https://jestjs.io/docs/en/configuration.html

module.exports = {
  // Automatically clear mock calls and instances between every test
  clearMocks: true,

  // Indicates whether the coverage information should be collected while executing the test
  collectCoverage: true,

  // An array of glob patterns indicating a set of files for which coverage information should be collected.
  // Barrels only re-export (lint-enforced), and page objects, mocks and shared test helpers are test support. The Playwright files (page objects and the `./playwright` entry) run in Node.js inside the Playwright runner, which Jest never loads
  collectCoverageFrom: [
    "src/**",
    "!src/**/index.ts",
    "!src/**/*.pom.ts",
    "!src/**/*.playwright.ts",
    "!src/playwright.ts",
    "!src/**/*.mock.{ts,tsx}",
    "!src/shared/testing/**",
  ],

  // The directory where Jest should output its coverage files
  coverageDirectory: "coverage",

  // Empties the Emotion caches before each test, so that the CSS rules of earlier tests do not slow down the role queries of the later ones
  setupFilesAfterEnv: ["<rootDir>/jest.setup.cjs"],

  // An object that configures minimum threshold enforcement for coverage results
  coverageThreshold: {
    global: {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100,
    },
  },

  // A module name mapper for the "@/" alias of "src/", as in tsconfig.json and vite.config.js
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" },

  // The graph runs only in browsers
  testEnvironment: "jsdom",

  // `browser` is the default of the environment, and `umd` selects the build of the d3 packages of React Flow that Jest can load
  testEnvironmentOptions: { customExportConditions: ["browser", "umd"] },

  // React Flow is published only as ES modules, and so are the sources of its d3 packages, so Babel transforms them as it does the ones of the graph. pnpm puts both under a `.pnpm` folder
  transformIgnorePatterns: ["/node_modules/(?!(?:\\.pnpm/)?(?:@xyflow|d3-))"],

  // The glob patterns Jest uses to detect test files
  testMatch: ["<rootDir>/src/**/*.spec.{ts,tsx}"],
};
