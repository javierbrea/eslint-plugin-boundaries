/** What a spec changes in the config of the small project. Each option replaces the one of the project */
export type SmallProjectChanges = {
  /** The policies of the rule, which are `SMALL_PROJECT_POLICIES` when they are not given */
  readonly policies?: readonly unknown[];
  /** The element descriptors of the settings */
  readonly elements?: readonly unknown[];
  /** The file descriptors of the settings */
  readonly files?: readonly unknown[];
};
