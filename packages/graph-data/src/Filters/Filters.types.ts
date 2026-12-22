import type {
  DependencyRelationshipKind,
  DependencyVerdict,
  ProjectDependency,
} from "@boundaries/analysis";

/** Which files and dependencies are kept. An option that is not given keeps everything; a list keeps what it lists, so an empty one keeps nothing */
export type ProjectFilters = {
  /** Verdicts of the dependencies to keep */
  readonly verdicts?: readonly DependencyVerdict["status"][];
  /** Deciding policies to keep, by index, `null` for the default. A dependency that no policy decided is dropped */
  readonly policies?: readonly (number | null)[];
  /** Whether the dependencies to keep import values or only types */
  readonly importKinds?: readonly ProjectDependency["importKind"][];
  /** Syntaxes of the statements of the dependencies to keep */
  readonly syntaxes?: readonly ProjectDependency["syntax"][];
  /** What the target is to the file that has the dependency, `null` for none */
  readonly relationships?: readonly (DependencyRelationshipKind | null)[];
  /** A file with any of them is dropped, with the dependencies from it and to it. It lists what to drop, so an empty one drops nothing */
  readonly hiddenFileCategories?: readonly string[];
  /** Glob of the files to keep: a file that does not match is dropped, with the dependencies from it and to it. An empty one keeps every file */
  readonly pathGlob?: string;
};
