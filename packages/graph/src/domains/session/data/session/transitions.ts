import type { GraphEvaluation } from "@/contract";
import {
  adjustToAnalysis,
  setExpanded,
} from "@/domains/session/helpers/graphOptions";
import type { OptionsTransition } from "@/domains/session/helpers/graphOptions";

import type { SessionState } from "./session.types";

/** The state before the first evaluation */
export const INITIAL_STATE: SessionState = {
  evaluation: null,
  problems: null,
  analysis: null,
  options: {},
  selection: null,
  toggledNode: null,
  viewId: null,
  animations: "auto",
};

/**
 * Receives an evaluation from the host. With a `stale` one everything stays as it is. An invalid config keeps the options, the selection and the last analysis, so that the graph comes back as it was once the config is fixed.
 * @param state The current state.
 * @param evaluation The evaluation.
 * @returns The new state.
 */
export function receiveEvaluation(
  state: SessionState,
  evaluation: GraphEvaluation
): SessionState {
  if (evaluation.status === "stale") {
    return { ...state, evaluation };
  }
  if (evaluation.status === "invalid") {
    return { ...state, evaluation, problems: evaluation.problems };
  }
  const { analysis } = evaluation;
  const adjusted = changeOptions(state, (options) =>
    adjustToAnalysis(options, state.analysis, analysis)
  );

  return {
    ...adjusted,
    evaluation,
    problems: null,
    analysis,
    // What the user opened or closed is not what changes with a new analysis. A host may pass the same one again, which changes nothing
    toggledNode: analysis === state.analysis ? adjusted.toggledNode : null,
  };
}

/**
 * Changes the options. The node that the user opened or closed is no longer what the graph shows as the last change.
 * @param state The current state.
 * @param transition Returns the new options, or the same object to change nothing.
 * @returns The new state, or the same object when the options do not change.
 */
export function changeOptions(
  state: SessionState,
  transition: OptionsTransition
): SessionState {
  const options = transition(state.options);

  return options === state.options
    ? state
    : { ...state, options, toggledNode: null };
}

/**
 * Opens or closes a node, and keeps it as the one just toggled.
 * @param state The current state.
 * @param id The id of the node.
 * @param isExpanded Whether to open it.
 * @returns The new state, or the same object when the node is already so.
 */
export function changeExpanded(
  state: SessionState,
  id: string,
  isExpanded: boolean
): SessionState {
  const changed = changeOptions(state, (options) =>
    setExpanded(options, id, isExpanded)
  );

  return changed === state
    ? state
    : { ...changed, toggledNode: { id, isExpanded } };
}
