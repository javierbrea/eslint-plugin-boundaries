import type {
  DependencyResult,
  DependencyVerdict,
  EntityDescription,
  PolicyRef,
  ProjectAnalysis,
} from "@boundaries/analysis";

import type {
  Endpoint,
  ExternalEndpoint,
  ProjectEndpoints,
} from "./Endpoints.types";

/** An endpoint while the analysis is read, whose description may come from a later dependency */
type EndpointBuilder = Pick<Endpoint, "kind" | "key"> & {
  description: Endpoint["description"];
};

/** The endpoints given so far, by kind and by key */
type KnownEndpoints = Readonly<
  Record<Endpoint["kind"], Map<string, EndpointBuilder>>
>;

/** Gives the only endpoint of a kind and a key, and describes it when nothing did before */
type ReadEndpoint = (
  kind: Endpoint["kind"],
  key: string,
  description: Endpoint["description"]
) => Endpoint;

/** Any verdict, with the policy that decided it when one did */
type VerdictWithPolicy = Pick<DependencyVerdict, "status"> & {
  readonly policy?: PolicyRef;
};

/** What a module is, by the origin that the analysis describes. A module described as local is one that nothing resolved to a file */
const MODULE_KINDS: Readonly<
  Record<EntityDescription["module"]["origin"], Endpoint["kind"]>
> = {
  external: "external-module",
  core: "core-module",
  local: "unresolved-module",
};

/** A source that is a path from the folder of the file that has the dependency, and so never the one of a package */
const RELATIVE_SOURCE = /^\.{1,2}(?:\/|$)/;

/** A source that is an address and not the name of a package: an absolute path, such as `/vite.svg`, or a URL, such as `https://esm.sh/react` or `data:text/css,a{}`. Any other scheme with no `/` after it goes before a name, such as in `node:fs/promises` or `jsr:@std/path` */
const SOURCE_WITH_NO_PACKAGE = /^(?:data:|(?:[a-z][\d+.a-z-]*:)?\/)/i;

/** What joins a scheme and a scope, such as in `jsr:@std/path` */
const SCOPE_AFTER_SCHEME = ":@";

/** The path of the root of the project */
const ROOT_PATH = ".";

/**
 * Creates the function that gives the endpoints of an analysis.
 * @returns A function that returns the same object every time it receives the same kind and key. The endpoint keeps the first description that it receives, also when it comes after the endpoint was given.
 */
function createEndpointReader(): ReadEndpoint {
  // The kind is part of the identity: a core module and an external one may have the same name, such as `punycode` and `punycode/`
  const known: KnownEndpoints = {
    file: new Map(),
    "external-module": new Map(),
    "core-module": new Map(),
    "unresolved-module": new Map(),
  };

  return (kind, key, description) => {
    const endpoint = known[kind].get(key) ?? { kind, key, description };
    endpoint.description ??= description;
    known[kind].set(key, endpoint);
    return endpoint;
  };
}

/**
 * Finds the path that a relative source points to. The package runs in browsers, so it cannot use the `path` module of Node.js.
 * @param from The path of the file that has the dependency.
 * @param source The relative source, as its statement writes it.
 * @returns The path from the root of the project, which is `.` for the root itself. One above the root keeps its `..`.
 */
function resolvePath(from: string, source: string): string {
  const resolved = from.split("/").slice(0, -1);

  for (const segment of source.split("/")) {
    const last = resolved.at(-1);

    if (segment === ".." && last !== undefined && last !== "..") {
      resolved.pop();
    } else if (segment !== "" && segment !== ".") {
      resolved.push(segment);
    }
  }
  return resolved.join("/") || ROOT_PATH;
}

/**
 * Says what a module is.
 * @param source The source that the statement of the dependency writes.
 * @param description What the analysis describes of it, or `undefined` when it does not read the dependency.
 * @returns The kind of the origin that the analysis describes. With no description, a relative source is the one of a module that nothing resolves, and any other the one of an external module.
 */
function getModuleKind(
  source: string,
  description: Endpoint["description"]
): Endpoint["kind"] {
  if (description) {
    return MODULE_KINDS[description.module.origin];
  }
  return RELATIVE_SOURCE.test(source) ? "unresolved-module" : "external-module";
}

/**
 * Names the module of a source that is not relative.
 * @param result The result of the dependency.
 * @param name The name of the target.
 * @returns The name of the target for an absolute path, for a URL and when the analysis describes no source, and otherwise the name of the module without the path inside it, such as `react` or `jsr:@std/path`.
 */
function getModuleName(result: DependencyResult, name: string): string {
  const { source } = result.dependency;
  const described = result.description?.to.module.source ?? null;

  if (described === null || SOURCE_WITH_NO_PACKAGE.test(source)) {
    return name;
  }
  // The analysis reads a scope only at the start of a source, so of `jsr:@std/path/posix` it describes `jsr:@std`, which many packages share
  return described.includes(SCOPE_AFTER_SCHEME)
    ? source.split("/", 2).join("/")
    : described;
}

/**
 * Reads what a dependency points to.
 * @param result The result of the dependency.
 * @param readEndpoint The function that gives the endpoints of the analysis.
 * @returns The endpoint of the file when the target is a file, whatever the origin of its description, and otherwise the one of its module. A module whose statement writes a relative source has the path it points to, whatever its kind, so that the same source in two folders is not the same module. One whose statement writes an absolute path or a URL has the name of its target. Any other has its name without the path inside it, or the name of its target when the analysis describes none.
 */
function readTarget(
  result: DependencyResult,
  readEndpoint: ReadEndpoint
): Endpoint {
  const { from, source, target } = result.dependency;
  const description = result.description?.to;

  if (target.kind === "file") {
    // The path of the description is relative to `boundaries/root-path`, so the file is the one that the target names
    return readEndpoint("file", target.path, description);
  }
  // The analysis describes a module by what its statement writes, and its name may be another, such as the path already resolved
  const kind = getModuleKind(source, description);
  // The settings can make a relative source external, and the one of its description is then only `.` or `..`, whatever the rest of it
  const key = RELATIVE_SOURCE.test(source)
    ? resolvePath(from, source)
    : getModuleName(result, target.name);

  return readEndpoint(kind, key, description);
}

/**
 * Reads the files and the dependencies of an analysis as ends and the links between them.
 * @param analysis The analysis of the project, which is not changed.
 * @returns The files of the analysis and a link for each dependency, both in its order. Each path and each module has one endpoint, the same object wherever it appears. A path that `files` of the analysis does not have, and a module, take the first description that a dependency gives them, whatever the position of the dependencies that the analysis did not read.
 */
export function readEndpoints(analysis: ProjectAnalysis): ProjectEndpoints {
  const readEndpoint = createEndpointReader();

  // The files go first, so that a file of the analysis always has its own description
  const files = Array.from(analysis.files, ([path, description]) =>
    readEndpoint("file", path, description)
  );
  const links = analysis.dependencies.map((result) => ({
    result,
    from: readEndpoint("file", result.dependency.from, undefined),
    to: readTarget(result, readEndpoint),
  }));

  return { files, links };
}

/**
 * Says whether an endpoint is outside the project, which is what the graph calls an external module.
 * @param endpoint The endpoint.
 * @returns True for the external and the core modules, and false for a file, whatever the origin of its description, and for a module that nothing resolves.
 */
export function isExternalEndpoint(
  endpoint: Endpoint
): endpoint is ExternalEndpoint {
  return endpoint.kind === "external-module" || endpoint.kind === "core-module";
}

/**
 * Reads which policy decided a dependency.
 * @param result The result of the dependency.
 * @returns The policy, whose index is `null` when it is the default, or `undefined` when no policy decided it: the rule does not check it, no dependency is evaluated, or its custom message fails to render, and then the analysis does not say which policy disallowed it.
 */
export function getDecidingPolicy(
  result: DependencyResult
): PolicyRef | undefined {
  const verdict: VerdictWithPolicy = result.verdict;
  return verdict.policy;
}
