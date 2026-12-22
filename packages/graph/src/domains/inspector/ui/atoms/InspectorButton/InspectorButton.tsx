import Button from "@mui/material/Button";
import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";

import { ONE_LINE } from "@/domains/inspector/ui/helpers/oneLine";

import type { InspectorButtonProps } from "./InspectorButton.types";

// Lower than the buttons of the theme, because it is among rows of text, and with the color of what can be pressed
const Action = styled(Button, {
  shouldForwardProp: (prop) => prop !== "isCompact",
})<{ isCompact: boolean }>(({ isCompact }) => ({
  height: isCompact ? 24 : 28,
  maxWidth: "100%",
  padding: "0 10px",
  color: "var(--jsb-accent)",
}));

// Taller than the line of the button, which would cut the letters that go below it
const Label = styled("span")({
  ...ONE_LINE,
  lineHeight: 1.4,
});

/**
 * A button of the inspector.
 * @param props InspectorButton props.
 * @param props.label What the button says.
 * @param props.accessibleName What assistive technology reads instead.
 * @param props.title The tooltip of the button.
 * @param props.isCompact Whether it is as low as the head of the pane needs.
 * @param props.onPress Called when the user presses the button.
 * @returns The button.
 */
export function InspectorButton({
  label,
  accessibleName,
  title,
  isCompact = false,
  onPress,
}: Readonly<InspectorButtonProps>): ReactNode {
  return (
    <Action
      variant="outlined"
      isCompact={isCompact}
      aria-label={accessibleName}
      title={title}
      onClick={onPress}
    >
      <Label>{label}</Label>
    </Action>
  );
}
