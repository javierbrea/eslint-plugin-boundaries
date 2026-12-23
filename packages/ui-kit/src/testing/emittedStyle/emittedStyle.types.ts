/** What the CSS of an element declares under a container query. */
export type ContainerStyle = {
  /** The condition of the query, such as `sidebar (width < 760px)`. */
  readonly condition: string;
  /** What it declares, by property. */
  readonly style: Readonly<Record<string, string>>;
};
