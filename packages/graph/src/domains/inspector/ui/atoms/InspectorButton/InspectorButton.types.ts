/** Props of {@link InspectorButton} */
export type InspectorButtonProps = {
  /** What the button says, cut to the width of the pane */
  readonly label: string;
  /** What assistive technology reads instead, when the label is not enough to know what the button does. It includes the label */
  readonly accessibleName?: string;
  /** The tooltip of the button, such as the whole name that the label shortens */
  readonly title?: string;
  /** Whether it is as low as the head of the pane needs */
  readonly isCompact?: boolean;
  /** Called when the user presses the button */
  readonly onPress: () => void;
};
