import InputBase from "@mui/material/InputBase";
import { styled } from "@mui/material/styles";
import Tooltip from "@mui/material/Tooltip";
import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";

import { FOCUS_RING, HIGHLIGHTED } from "@/helpers/theme";

import { DRAFT_COMMIT_DELAY } from "./DraftField.constants";
import type { DraftFieldProps } from "./DraftField.types";

// As tall as an outlined button, so that both are aligned in a row
const Frame = styled("label")(({ theme }) => ({
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  boxSizing: "border-box",
  maxWidth: "100%",
  height: 30,
  padding: "0 10px",
  border: "1px solid transparent",
  borderColor: "var(--jsb-line-strong)",
  borderRadius: "var(--jsb-radius)",
  color: "var(--jsb-muted)",
  ...theme.typography.body2,
  whiteSpace: "nowrap",
  "&:focus-within": { outline: FOCUS_RING, outlineOffset: 2 },
  ...HIGHLIGHTED,
}));

const Input = styled(InputBase)({
  minWidth: 0,
  color: "var(--jsb-ink)",
  "& input": { width: 170, padding: 0 },
  "& input[type='number']": { width: 38 },
  // MUI draws the placeholder with the color of the text and an opacity of its own for each theme
  "& input::placeholder": { color: "var(--jsb-muted)", opacity: 1 },
});

/**
 * A field that keeps what the user types as a draft, and commits it on Enter, when the field loses the focus, or a moment after the last key. A draft that is not a value is never committed: it stays while the user types, and Enter or leaving the field bring back the value in force. A value that changes from outside replaces the draft. The help is on screen while the pointer or the focus is in the field, until the user types.
 * @param props DraftField props.
 * @param props.label What the field holds.
 * @param props.help What the user needs to know to fill it.
 * @param props.type What kind of field it is.
 * @param props.value The value in force.
 * @param props.placeholder An example of a value, for the empty field.
 * @param props.min The lowest value of a field of numbers.
 * @param props.maxLength How many characters the field takes at most.
 * @param props.isHighlighted Whether the field stands out, because its value is not the default one.
 * @param props.read Reads what the user typed: the value as the field shows it, or `null` when it is not a value.
 * @param props.onCommit Called with the new value.
 * @returns The field, with its label.
 */
export function DraftField({
  label,
  help,
  type,
  value,
  placeholder,
  min,
  maxLength,
  isHighlighted = false,
  read,
  onCommit,
}: Readonly<DraftFieldProps>): ReactNode {
  // What the user typed since the field settled for the last time, or `null` when the field shows the value in force
  const [draft, setDraft] = useState<string | null>(null);
  // The last value that the field knows of: the one in force, or the one it has just committed. Any other one comes from outside
  const [knownValue, setKnownValue] = useState(value);
  // Whether the pointer or the focus asks for the help
  const [isHelpWanted, setIsHelpWanted] = useState(false);
  const helpId = useId();

  if (value !== knownValue) {
    setKnownValue(value);
    setDraft(null);
  }

  /**
   * Commits what the user typed, if it is a value and not the one in force.
   * @param text What the user typed.
   */
  function commit(text: string): void {
    const next = read(text);

    if (next !== null && next !== value) {
      setKnownValue(next);
      onCommit(next);
    }
  }

  // The timer starts with a key and commits with the props of the last render
  const commitRef = useRef(commit);
  useEffect(() => {
    commitRef.current = commit;
  });

  useEffect(() => {
    if (draft === null) {
      return undefined;
    }
    const timer = setTimeout(
      () => commitRef.current(draft),
      DRAFT_COMMIT_DELAY
    );

    return () => clearTimeout(timer);
  }, [draft]);

  /** Commits the draft and shows the value in force, which is the one that it leaves. The help does not come back until the user asks for it again. */
  function settle(): void {
    if (draft !== null) {
      commit(draft);
      setDraft(null);
      setIsHelpWanted(false);
    }
  }

  return (
    <Tooltip
      id={helpId}
      // A text would also be the native `title` of the label, which repeats the help
      title={<>{help}</>}
      describeChild
      placement="bottom-start"
      // The help covers the controls under the field, so it goes away with the first key. A draft says so also to a tooltip that was about to open
      open={isHelpWanted && draft === null}
      onOpen={() => setIsHelpWanted(true)}
      onClose={() => setIsHelpWanted(false)}
      // The help describes the input also while it does not show, so it is always in the page
      slotProps={{ popper: { keepMounted: true } }}
    >
      <Frame data-highlighted={isHighlighted ? "" : undefined}>
        {label}
        <Input
          type={type}
          value={draft ?? value}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          slotProps={{
            input: {
              "aria-describedby": helpId,
              min,
              maxLength,
            },
          }}
          onChange={({ target }) => setDraft(target.value)}
          onKeyDown={({ key }) => {
            if (key === "Enter") {
              settle();
            }
          }}
          onBlur={settle}
        />
      </Frame>
    </Tooltip>
  );
}
