// Reads a package (its boundaries config and its imports) and writes the Project that @boundaries/analysis takes
// Usage: node read-project.mjs <folder of the package> <output json>
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [dir, out] = process.argv.slice(2);
const root = path.resolve(dir);
const req = createRequire(path.join(root, "package.json"));
const ts = req("typescript");
const configs = (
  await import(pathToFileURL(path.join(root, "eslint.config.mjs")))
).default;
const own = configs.find((c) => c.settings?.["boundaries/elements"]);
const pick = (o) =>
  Object.fromEntries(
    Object.entries(o).filter(([k]) => k.startsWith("boundaries/"))
  );
const config = { settings: pick(own.settings), rules: pick(own.rules) };
const walk = (folder) =>
  fs
    .readdirSync(folder, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && /\.(ts|tsx)$/.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name));
const rel = (f) => path.relative(root, f).split(path.sep).join("/");
const abs = walk(path.join(root, "src"));
const files = abs.map(rel).sort();
const known = new Set(files);
const options = ts.parseJsonConfigFileContent(
  ts.readConfigFile(path.join(root, "tsconfig.json"), ts.sys.readFile).config,
  ts.sys,
  root
).options;
const named = (elements) =>
  elements.map((element) => ({
    kind: "named",
    name: (element.propertyName ?? element.name).text,
  }));
const importedBy = (clause) => {
  const bindings = clause?.namedBindings;
  const specifiers = clause?.name
    ? [{ kind: "default", name: clause.name.text }]
    : [];
  if (!bindings) return specifiers;
  return ts.isNamespaceImport(bindings)
    ? [...specifiers, { kind: "namespace", name: bindings.name.text }]
    : [...specifiers, ...named(bindings.elements)];
};
const kindOf = (isTypeOnly) => (isTypeOnly ? "type" : "value");

// What a call brings, for import() and require()
const readCall = (node) => {
  const [source] = node.arguments;
  if (node.arguments.length !== 1 || !ts.isStringLiteral(source)) return null;
  if (node.expression.kind === ts.SyntaxKind.ImportKeyword)
    return [source.text, "dynamic-import", "value", []];
  return ts.isIdentifier(node.expression) && node.expression.text === "require"
    ? [source.text, "require", "value", []]
    : null;
};
// What a node of the syntax tree brings: source, syntax, import kind and specifiers, or null
const readNode = (node) => {
  if (ts.isImportDeclaration(node))
    return [
      node.moduleSpecifier.text,
      "import",
      kindOf(node.importClause?.isTypeOnly),
      importedBy(node.importClause),
    ];
  if (ts.isExportDeclaration(node) && node.moduleSpecifier)
    return [
      node.moduleSpecifier.text,
      "export-from",
      kindOf(node.isTypeOnly),
      node.exportClause && ts.isNamedExports(node.exportClause)
        ? named(node.exportClause.elements)
        : [],
    ];
  return ts.isCallExpression(node) ? readCall(node) : null;
};
const targetOf = (source, file) => {
  const { resolvedModule } = ts.resolveModuleName(
    source,
    file,
    options,
    ts.sys
  );
  const target =
    resolvedModule && !resolvedModule.isExternalLibraryImport
      ? rel(resolvedModule.resolvedFileName)
      : undefined;
  return target && known.has(target)
    ? { kind: "file", path: target }
    : { kind: "external", name: source };
};

const dependencies = [];
for (const file of abs) {
  const visit = (node) => {
    const read = readNode(node);
    if (read) {
      const [source, syntax, importKind, specifiers] = read;
      dependencies.push({
        from: rel(file),
        target: targetOf(source, file),
        source,
        syntax,
        importKind,
        specifiers,
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(
    ts.createSourceFile(
      file,
      fs.readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true
    )
  );
}
fs.writeFileSync(out, JSON.stringify({ config, files, dependencies }));
process.stdout.write(
  `${files.length} files, ${dependencies.length} dependencies\n`
);
