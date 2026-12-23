/** How much a group holds: files or, when it is about modules out of the project or that nothing resolves, modules */
export type GroupSize = {
  /** What is counted */
  readonly unit: "files" | "modules";
  /** How many there are */
  readonly count: number;
};
