import { aggregateProject } from "@boundaries/graph-data";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import type { GraphTarget } from "@/contract";
import { findSelection } from "@/domains/session/helpers/selection";

import type {
  OpenTarget,
  Session,
  SessionActions,
  SessionContent,
} from "./session.types";
import { SessionActionsContext, SessionContext } from "./sessionContext";
import type { SessionProviderProps } from "./SessionProvider.types";
import {
  INITIAL_STATE,
  changeExpanded,
  changeOptions,
  receiveEvaluation,
} from "./transitions";

/**
 * Keeps what a graph shows: the last analysis that the host passed, and what the user chose for it. It aggregates the project once for all that read the graph, and only when the analysis or the options change.
 * @param props SessionProvider props.
 * @param props.evaluation What the host knows about the evaluation of the project.
 * @param props.onOpen Called when the user asks to open a file or a dependency. Without it the session says that nothing can be opened.
 * @param props.children What reads the session.
 * @returns The provider.
 */
export function SessionProvider({
  evaluation,
  onOpen,
  children,
}: Readonly<SessionProviderProps>): ReactNode {
  const [state, setState] = useState(() =>
    receiveEvaluation(INITIAL_STATE, evaluation)
  );

  // The state receives the evaluation while rendering and not in an effect, which would first draw the previous graph as if it were up to date
  if (state.evaluation !== evaluation) {
    setState((current) => receiveEvaluation(current, evaluation));
  }

  const {
    analysis,
    problems,
    options,
    selection,
    toggledNode,
    viewId,
    animations,
  } = state;
  const isStale = evaluation.status === "stale";

  const graph = useMemo(
    () => (analysis === null ? null : aggregateProject(analysis, options)),
    [analysis, options]
  );

  const content = useMemo<SessionContent>(() => {
    if (problems !== null) {
      return { status: "invalid", problems };
    }
    if (analysis === null || graph === null) {
      return { status: "loading" };
    }
    return {
      status: "ready",
      analysis,
      graph,
      selection: findSelection(graph, selection),
    };
  }, [analysis, graph, problems, selection]);

  // A host may pass another callback each time it renders, so the session gives one function that calls the last of them. Otherwise all that reads the session would render again with the host
  const onOpenRef = useRef(onOpen);
  useEffect(() => {
    onOpenRef.current = onOpen;
  }, [onOpen]);
  const [openLast] = useState<OpenTarget>(
    () => (target: GraphTarget) => onOpenRef.current?.(target)
  );
  const openTarget = onOpen === undefined ? undefined : openLast;

  const session = useMemo<Session>(
    () => ({
      content,
      isStale,
      openTarget,
      options,
      toggledNode,
      viewId,
      animations,
    }),
    [content, isStale, openTarget, options, toggledNode, viewId, animations]
  );

  const [actions] = useState<SessionActions>(() => ({
    changeOptions: (transition) =>
      setState((current) => changeOptions(current, transition)),
    setExpanded: (id, isExpanded) =>
      setState((current) => changeExpanded(current, id, isExpanded)),
    select: (selected) =>
      setState((current) => ({ ...current, selection: selected })),
    showView: (id) => setState((current) => ({ ...current, viewId: id })),
    setAnimations: (chosen) =>
      setState((current) => ({ ...current, animations: chosen })),
  }));

  return (
    <SessionActionsContext value={actions}>
      <SessionContext value={session}>{children}</SessionContext>
    </SessionActionsContext>
  );
}
