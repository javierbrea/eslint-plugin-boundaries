import type { GraphGroupBy } from "@boundaries/graph-data";

/** Props of {@link GroupByPicker} */
export type GroupByPickerProps = {
  /** What the files are grouped by, or `undefined` for the element type, which is the default */
  readonly groupBy: GraphGroupBy | undefined;
  /** The keys that the elements of the project capture, each of which the files can be grouped by */
  readonly capturedKeys: readonly string[];
  /** Called with what the user picks, when it is not what the files are grouped by */
  readonly onChange: (groupBy: GraphGroupBy) => void;
};
