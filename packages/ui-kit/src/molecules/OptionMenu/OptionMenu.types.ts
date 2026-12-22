/** An option of an {@link OptionMenu}. */
export type OptionMenuOption = {
  /** Stable id of the option, which the menu gives back when the option is checked. */
  readonly id: string;
  /** The name that the user reads. */
  readonly label: string;
};

/** Props of {@link OptionMenu}. */
export type OptionMenuProps = {
  /** What the button chooses, such as `Group by`. The button says it before what is chosen, and it is the accessible name of the menu. */
  readonly label: string;
  /** The options, in the order they are listed. */
  readonly options: readonly OptionMenuOption[];
  /** The ids of the checked options, which is one at most in a single choice. An id that is not in `options` counts for nothing. */
  readonly selected: readonly string[];
  /** Whether several options can be checked at once, or none. It defaults to `false`, a choice of one. */
  readonly isMultiple?: boolean;
  /** Whether the button stands out, because its choice is not the default one. It defaults to `false`. */
  readonly isHighlighted?: boolean;
  /** Called when the user changes what is checked, with the ids of all the checked options in the order of `options`. A single choice calls it with one id, and not at all when the user picks the option that is already checked; a multiple one may call it with none. */
  readonly onChange: (ids: readonly string[]) => void;
  /** The test id of the root element, in place of the default one. */
  readonly testId?: string;
};
