import { FOCUS_RING } from "@boundaries/ui-kit";
import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";

import { EVALUATION_NOTE_TEST_ID } from "./EvaluationNote.constants";
import type { EvaluationNoteProps } from "./EvaluationNote.types";

const Frame = styled("div")(({ theme }) => ({
  display: "grid",
  boxSizing: "border-box",
  height: "100%",
  padding: 24,
  // `safe` keeps the first reason at the top when there are more than fit, instead of centering them out of reach
  alignContent: "safe center",
  justifyContent: "center",
  justifyItems: "center",
  gap: 10,
  overflow: "auto",
  textAlign: "center",
  color: "var(--jsb-muted)",
  // A detail quotes what the config has, which can be one long word
  overflowWrap: "anywhere",
  "& h2": {
    margin: 0,
    color: "var(--jsb-ink)",
    ...theme.typography.title,
  },
  "& p": { margin: 0, maxWidth: "52ch" },
  // The Tab key stops at a note that scrolls in the browsers that let the keyboard scroll it
  "&:focus-visible": { outline: FOCUS_RING, outlineOffset: -2 },
}));

const Problems = styled("ul")({
  display: "grid",
  gap: 10,
  maxWidth: "52ch",
  margin: 0,
  padding: 0,
  listStyle: "none",
});

const ProblemTitle = styled("strong")(({ theme }) => ({
  color: "var(--jsb-ink)",
  fontWeight: theme.typography.fontWeightMedium,
}));

/**
 * Says why there is no graph on screen: the project is being evaluated for the first time, which assistive technology announces when it can, or its config cannot be read, which it announces at once with each reason. It fills its container, as the view does.
 * @param props EvaluationNote props.
 * @param props.problems Why the config cannot be read, in order. Without them the project is being evaluated for the first time.
 * @returns The note.
 */
export function EvaluationNote({
  problems,
}: Readonly<EvaluationNoteProps>): ReactNode {
  if (problems === undefined) {
    return (
      <Frame key="loading" role="status" data-testid={EVALUATION_NOTE_TEST_ID}>
        <h2>Evaluating the project…</h2>
        <p>The graph draws as soon as the first evaluation arrives.</p>
      </Frame>
    );
  }
  return (
    // Its own key makes it a new element when the project was loading, because a change of role in the same one is not announced
    <Frame key="invalid" role="alert" data-testid={EVALUATION_NOTE_TEST_ID}>
      <h2>The config cannot be read</h2>
      <p>The graph draws nothing until the config is fixed.</p>
      <Problems>
        {problems.map(({ title, detail }, index) => (
          // Two problems can say the same, so the position tells them apart
          <li key={`${index}-${title}`}>
            <ProblemTitle>{title}</ProblemTitle>
            {detail === undefined ? null : <p>{detail}</p>}
          </li>
        ))}
      </Problems>
    </Frame>
  );
}
