/** Props of {@link DraftField}. */
export type DraftFieldProps = {
  /** What the field holds, which is its accessible name. */
  readonly label: string;
  /** What the user needs to know to fill it. It shows while the field has the focus or the pointer, and it is always the description of the field. */
  readonly help: string;
  /** What kind of field it is. */
  readonly type: "text" | "number";
  /** The value in force. */
  readonly value: string;
  /** An example of a value, for the empty field. */
  readonly placeholder?: string;
  /** The lowest value of a field of numbers, where its arrows stop. What the user types is up to `read`. */
  readonly min?: number;
  /** How many characters a field of text takes at most. */
  readonly maxLength?: number;
  /** Whether the field stands out, because its value is not the default one. It defaults to `false`. */
  readonly isHighlighted?: boolean;
  /** Reads what the user typed: the value as the field shows it, or `null` when it is not a value, which is never committed. */
  readonly read: (text: string) => string | null;
  /** Called with a value that `read` returned, when it is not the one in force. */
  readonly onCommit: (value: string) => void;
};
