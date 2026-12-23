import Button from "@mui/material/Button";
import { styled } from "@mui/material/styles";
import { useRef } from "react";
import type { ReactNode } from "react";

import { formatNumber } from "@/shared/helpers/formatCount";

import {
  CANCEL_LABEL,
  EDGE_NOTICE_THRESHOLD,
  LAYOUT_STATUS_TEST_ID,
  MIN_WEIGHT_STEP,
  PLACING_TEXT,
  PREVIOUS_DRAWING_TEXT,
  RETRY_LABEL,
} from "./LayoutStatus.constants";
import type { LayoutPhase, LayoutStatusProps } from "./LayoutStatus.types";

/** What it says of a layout that ended with no boxes */
const END_TEXTS: Readonly<
  Record<Exclude<LayoutPhase, "idle" | "placing">, string>
> = {
  cancelled: "Layout cancelled.",
  "timed-out": "The layout took too long and was stopped.",
  failed: "The layout failed.",
};

/** A button that stops the layout, starts it again or hides the smallest edges, with its text */
type MessageButton =
  | { readonly action: "cancel" | "retry"; readonly label: string }
  | {
      readonly action: "raise";
      readonly label: string;
      /** How many dependencies an edge needs once the smallest ones are hidden */
      readonly minWeight: number;
    };

/** What there is to say, and what the user can do about it */
type Message = {
  /** What it says */
  readonly text: string;
  /** The button of what the user can do, or `null` when there is nothing to do */
  readonly button: MessageButton | null;
};

/**
 * Finds what there is to say.
 * @param props The props of the status.
 * @param props.phase How the layout is.
 * @param props.hasDrawing Whether the Map shows a drawing.
 * @param props.edgeCount How many edges are drawn.
 * @param nextWeight How many dependencies an edge needs once the smallest ones are hidden, or `null` when none can be hidden.
 * @returns The text and its button, or `null` when there is nothing.
 */
function getMessage(
  {
    phase,
    hasDrawing,
    edgeCount,
  }: Readonly<Pick<LayoutStatusProps, "phase" | "hasDrawing" | "edgeCount">>,
  nextWeight: number | null
): Message | null {
  if (phase === "placing") {
    return {
      text: PLACING_TEXT,
      button: { action: "cancel", label: CANCEL_LABEL },
    };
  }
  if (phase !== "idle") {
    return {
      text: hasDrawing
        ? `${END_TEXTS[phase]} ${PREVIOUS_DRAWING_TEXT}`
        : END_TEXTS[phase],
      button: { action: "retry", label: RETRY_LABEL },
    };
  }
  if (edgeCount > EDGE_NOTICE_THRESHOLD) {
    return {
      text: `${formatNumber(edgeCount)} edges are hard to read.`,
      button:
        nextWeight === null
          ? null
          : {
              action: "raise",
              label: `Hide those with fewer than ${formatNumber(nextWeight)} dependencies`,
              minWeight: nextWeight,
            },
    };
  }
  return null;
}

const Root = styled("div")(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  gap: 10,
  ...theme.typography.body1,
  color: "var(--jsb-ink)",
  // It takes the focus only when the button that had it is gone, and it is not a control
  outline: "none",
  "&[data-shown]": {
    padding: "6px 12px",
    border: "1px solid var(--jsb-line-strong)",
    borderRadius: "var(--jsb-radius)",
    background: "var(--jsb-card)",
  },
}));

// A button that reads as part of the text next to it
const Action = styled(Button)({
  height: "auto",
  padding: "2px 4px",
  color: "var(--jsb-accent)",
});

/**
 * Says how the layout of the Map is, with what the user can do: that it is running, with a button that stops it, or how it ended when it gave no boxes, with a button that starts it again. When there is nothing to say of the layout and there are too many edges to be read, it says that, with a button that hides the smallest ones, unless none can be hidden. Assistive technology announces each change.
 * @param props LayoutStatus props.
 * @param props.phase How the layout is.
 * @param props.hasDrawing Whether the Map shows a drawing.
 * @param props.edgeCount How many edges are drawn.
 * @param props.minWeight How many dependencies an edge needs now to be shown.
 * @param props.leastWeight How many dependencies the thinnest of the edges that can be hidden has.
 * @param props.onCancel Called when the user stops the layout.
 * @param props.onRetry Called when the user asks for the layout again.
 * @param props.onRaiseMinWeight Called with the number of dependencies that an edge needs when the user hides the smallest edges.
 * @returns The text with its button, or an empty element when there is nothing to say.
 */
export function LayoutStatus({
  phase,
  hasDrawing,
  edgeCount,
  minWeight,
  leastWeight,
  onCancel,
  onRetry,
  onRaiseMinWeight,
}: Readonly<LayoutStatusProps>): ReactNode {
  const rootRef = useRef<HTMLDivElement>(null);
  // It is more than what the thinnest edge has, so that the button always hides something
  const nextWeight =
    leastWeight === null
      ? null
      : Math.max(minWeight + MIN_WEIGHT_STEP, leastWeight + 1);
  const message = getMessage({ phase, hasDrawing, edgeCount }, nextWeight);
  const button = message?.button ?? null;

  /**
   * Does what the button says. The one that stops the layout stays as the one that starts it again, and keeps the focus. The others leave with what they say, so the focus goes first to the status: the button would take it away with it, and the keyboard would start again from the top of the page.
   * @param pressed The button.
   */
  function act(pressed: MessageButton): void {
    if (pressed.action === "cancel") {
      onCancel();
      return;
    }
    rootRef.current?.focus();
    if (pressed.action === "raise") {
      onRaiseMinWeight(pressed.minWeight);
    } else {
      onRetry();
    }
  }

  return (
    <Root
      ref={rootRef}
      tabIndex={-1}
      data-testid={LAYOUT_STATUS_TEST_ID}
      data-shown={message === null ? undefined : ""}
    >
      {/* It is in the document before there is anything to say, because a status that appears with its text is not announced. The button is out of it, so that only what is new is announced */}
      <span role="status">{message?.text}</span>
      {button === null ? null : (
        <Action variant="text" onClick={() => act(button)}>
          {button.label}
        </Action>
      )}
    </Root>
  );
}
