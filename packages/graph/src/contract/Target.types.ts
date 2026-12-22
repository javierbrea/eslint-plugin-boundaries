import type { DependencyRef } from "@boundaries/analysis";

/** What the user asks the host to open from the graph: a file of the project, or a dependency of one */
export type GraphTarget =
  | {
      readonly kind: "file";
      /** Path of the file from the root of the project */
      readonly path: string;
    }
  | {
      readonly kind: "dependency";
      /** The file that has the dependency, and its position among the dependencies of that file */
      readonly ref: DependencyRef;
    };
