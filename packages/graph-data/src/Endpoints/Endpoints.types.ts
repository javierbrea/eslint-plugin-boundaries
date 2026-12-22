import type { DependencyResult, EntityDescription } from "@boundaries/analysis";

/** An end of a dependency: one object per path and one per module, so that it can key a `Map` */
export type Endpoint = {
  /** What it is: a file, a module outside the project, a module of Node.js, or a module that nothing resolves to a file, because the analysis describes it as local or, when it does not describe it, because its statement writes a relative source */
  readonly kind:
    | "file"
    | "external-module"
    | "core-module"
    | "unresolved-module";
  /** The path of a file, or the name of a module. For a module whose statement writes a relative source, whatever its kind, it is the path it points to from the root of the project */
  readonly key: string;
  /** What the analysis describes of it, or `undefined` when it describes nothing */
  readonly description: EntityDescription | undefined;
};

/** An endpoint outside the project: an external or a core module. A module that nothing resolves is not one */
export type ExternalEndpoint = Endpoint & {
  readonly kind: "external-module" | "core-module";
};

/** A dependency with its two ends */
export type Link = {
  /** The result of the analysis, the same object */
  readonly result: DependencyResult;
  /** The file that has the dependency */
  readonly from: Endpoint;
  /** What the dependency points to */
  readonly to: Endpoint;
};

/** The files and the dependencies of a project, as ends and the links between them */
export type ProjectEndpoints = {
  /** The files of the analysis, in its order. A path that only a dependency names is not here */
  readonly files: readonly Endpoint[];
  /** One per dependency, in the order of the analysis */
  readonly links: readonly Link[];
};
