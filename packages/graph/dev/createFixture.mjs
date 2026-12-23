#!/usr/bin/env node

/**
 * Creates the large project of the harness: it reads a package as ESLint does, its boundaries config and what its sources import, and writes it as the `Project` that `@boundaries/analysis` evaluates.
 *
 * Usage: `node dev/createFixture.mjs [folder]`, where `folder` is the one of the package, from the root of the repository. It is `packages/playground` by default.
 *
 * The config is the first object of the `eslint.config.*` of the package that has the boundaries elements, whose plugin has to be built. The files are the TypeScript ones of `src/`. A dependency is a file of the project only when its import resolves to one of them, and a module outside it in any other case, as for a package of the workspace, so the result does not depend on what else is built.
 *
 * It writes `dev/fixtures/project.json`, which git ignores: the harness offers the project when the file is there.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import ts from "typescript";

/** @import { Project, ProjectConfig, ProjectDependency, ProjectDependencyTarget, ProjectSpecifier } from "@boundaries/analysis" */

/** @typedef {Omit<ProjectDependency, "from" | "target">} Statement What a statement or a call imports, before its source is resolved */

const REPOSITORY = fileURLToPath(new URL("../../..", import.meta.url));
const OUTPUT = fileURLToPath(new URL("fixtures/project.json", import.meta.url));
const DEFAULT_FOLDER = "packages/playground";

/** The names that the config file of a package can have, in the order in which ESLint looks for them */
const CONFIG_FILES = [
  "eslint.config.js",
  "eslint.config.mjs",
  "eslint.config.cjs",
];

const SOURCE_PATTERN = /\.tsx?$/;
const BOUNDARIES_PREFIX = "boundaries/";

/**
 * Takes the settings or the rules of the boundaries plugin.
 * @param {Record<string, unknown>} entries The settings or the rules of an ESLint config object.
 * @returns {Record<string, unknown>} The ones of the plugin.
 */
function pickBoundaries(entries = {}) {
  return Object.fromEntries(
    Object.entries(entries).filter(([name]) =>
      name.startsWith(BOUNDARIES_PREFIX)
    )
  );
}

/**
 * Reads the boundaries config of a package.
 * @param {string} root The absolute path of the package.
 * @returns {Promise<ProjectConfig>} The settings and the rules of the boundaries plugin.
 * @throws When the package has no ESLint config, or none of its objects has elements.
 */
async function readConfig(root) {
  // ESLint runs in the folder of the package, and a config may look for other files from it
  process.chdir(root);

  const file = CONFIG_FILES.map((name) => path.join(root, name)).find(
    (candidate) => fs.existsSync(candidate)
  );

  if (file === undefined) {
    throw new Error(`it has none of ${CONFIG_FILES.join(", ")}`);
  }

  const { default: configs } = await import(pathToFileURL(file).href);
  const config = configs.find(({ settings }) =>
    Object.hasOwn(settings ?? {}, `${BOUNDARIES_PREFIX}elements`)
  );

  if (config === undefined) {
    throw new Error(
      `its ${path.basename(file)} has no ${BOUNDARIES_PREFIX}elements setting`
    );
  }
  return {
    settings: pickBoundaries(config.settings),
    rules: pickBoundaries(config.rules),
  };
}

/**
 * Reads how the package resolves its imports.
 * @param {string} root The absolute path of the package.
 * @returns {ts.CompilerOptions} The compiler options of its `tsconfig.json`.
 * @throws When the file cannot be read.
 */
function readCompilerOptions(root) {
  const { config, error } = ts.readConfigFile(
    path.join(root, "tsconfig.json"),
    ts.sys.readFile
  );

  if (error !== undefined) {
    throw new Error(ts.flattenDiagnosticMessageText(error.messageText, "\n"));
  }
  return ts.parseJsonConfigFileContent(config, ts.sys, root).options;
}

/**
 * Lists the names between the braces of an import or an export.
 * @param {ts.NodeArray<ts.ImportSpecifier | ts.ExportSpecifier>} elements The names.
 * @returns {ProjectSpecifier[]} The specifiers.
 */
function readNamed(elements) {
  return elements.map(({ name, propertyName }) => ({
    kind: "named",
    name: (propertyName ?? name).text,
    ...(propertyName !== undefined && { alias: name.text }),
  }));
}

/**
 * Lists what an import brings.
 * @param {ts.ImportClause | undefined} clause What the import has between `import` and `from`, or nothing in `import "x"`.
 * @returns {ProjectSpecifier[]} The specifiers.
 */
function readImported(clause) {
  const { name, namedBindings } = clause ?? {};
  /** @type {ProjectSpecifier[]} */
  const specifiers = [];

  if (name !== undefined) {
    specifiers.push({ kind: "default", name: name.text });
  }
  if (namedBindings !== undefined) {
    specifiers.push(
      ...(ts.isNamespaceImport(namedBindings)
        ? [{ kind: "namespace", name: namedBindings.name.text }]
        : readNamed(namedBindings.elements))
    );
  }
  return specifiers;
}

/**
 * Reads the source of an `import()` or a `require()`.
 * @param {ts.CallExpression} call A call of the code.
 * @returns {Statement | null} What it imports, or `null` when it is another call or its source is not a string.
 */
function readCall({ expression, arguments: args }) {
  const [source] = args;

  if (args.length !== 1 || !ts.isStringLiteral(source)) {
    return null;
  }

  const base = { source: source.text, importKind: "value", specifiers: [] };

  if (expression.kind === ts.SyntaxKind.ImportKeyword) {
    return { ...base, syntax: "dynamic-import" };
  }
  return ts.isIdentifier(expression) && expression.text === "require"
    ? { ...base, syntax: "require" }
    : null;
}

/**
 * Reads what a node of the code imports.
 * @param {ts.Node} node The node.
 * @returns {Statement | null} What it imports, or `null` when it imports nothing.
 */
function readStatement(node) {
  if (ts.isImportDeclaration(node)) {
    return {
      source: node.moduleSpecifier.text,
      syntax: "import",
      importKind: node.importClause?.isTypeOnly ? "type" : "value",
      specifiers: readImported(node.importClause),
    };
  }
  if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
    return {
      source: node.moduleSpecifier.text,
      syntax: "export-from",
      importKind: node.isTypeOnly ? "type" : "value",
      specifiers:
        node.exportClause && ts.isNamedExports(node.exportClause)
          ? readNamed(node.exportClause.elements)
          : [],
    };
  }
  return ts.isCallExpression(node) ? readCall(node) : null;
}

/**
 * Lists what a file imports, in the order of its code.
 * @param {string} file The absolute path of the file.
 * @returns {Statement[]} The imports.
 */
function readStatements(file) {
  /** @type {Statement[]} */
  const statements = [];
  const visit = (/** @type {ts.Node} */ node) => {
    const statement = readStatement(node);

    if (statement !== null) {
      statements.push(statement);
    }
    ts.forEachChild(node, visit);
  };

  visit(
    ts.createSourceFile(
      file,
      fs.readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest
    )
  );
  return statements;
}

/**
 * Reads a package.
 * @param {string} root The absolute path of the package.
 * @returns {Promise<Project>} Its config, its files and their dependencies.
 * @throws When its config, its `tsconfig.json` or its sources cannot be read.
 */
async function readProject(root) {
  const config = await readConfig(root);
  const options = readCompilerOptions(root);
  const toProjectPath = (/** @type {string} */ file) =>
    path.relative(root, file).split(path.sep).join("/");
  const files = fs
    .readdirSync(path.join(root, "src"), { recursive: true })
    .filter((file) => SOURCE_PATTERN.test(file))
    .map((file) => toProjectPath(path.join(root, "src", file)))
    .sort((a, b) => a.localeCompare(b, "en"));
  const known = new Set(files);

  /**
   * Finds what an import points to.
   * @param {string} source The source of the import.
   * @param {string} file The absolute path of the file that has it.
   * @returns {ProjectDependencyTarget} A file of the project, or a module outside it.
   */
  function resolveTarget(source, file) {
    const { resolvedModule } = ts.resolveModuleName(
      source,
      file,
      options,
      ts.sys
    );
    const target =
      resolvedModule && toProjectPath(resolvedModule.resolvedFileName);

    return known.has(target)
      ? { kind: "file", path: target }
      : { kind: "external", name: source };
  }

  const dependencies = files.flatMap((from) => {
    const file = path.join(root, from);

    return readStatements(file).map((statement) => ({
      from,
      target: resolveTarget(statement.source, file),
      ...statement,
    }));
  });

  return { config, files, dependencies };
}

/**
 * Writes the project of a package.
 * @param {string[]} args The arguments after the script: the folder of the package, or nothing.
 * @returns {Promise<number>} The exit code: 0 when the file is written, 2 for bad arguments and 1 when the package cannot be read.
 */
async function main(args) {
  if (args.length > 1) {
    console.error("Usage: node dev/createFixture.mjs [folder]");
    return 2;
  }

  const [folder = DEFAULT_FOLDER] = args;
  let project;

  try {
    project = await readProject(path.resolve(REPOSITORY, folder));
  } catch (error) {
    console.error(`createFixture: cannot read "${folder}": ${error.message}`);
    return 1;
  }

  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, JSON.stringify(project));
  process.stdout.write(
    `createFixture: ${project.files.length} files and ${project.dependencies.length} dependencies of "${folder}" in ${path.relative(REPOSITORY, OUTPUT)}\n`
  );
  return 0;
}

process.exitCode = await main(process.argv.slice(2));
