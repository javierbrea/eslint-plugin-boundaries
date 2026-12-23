import type { ProjectAnalysis } from "@boundaries/analysis";
import type { GraphOptions, ProjectGraph } from "@boundaries/graph-data";
import { useContext } from "react";
import type { Context } from "react";

import type { ToggledNode } from "@/domains/session/helpers/graphOptions";
import type { SelectedItem } from "@/domains/session/helpers/selection";
import type { AnimationsSetting } from "@/domains/session/helpers/settings";

import type {
  OpenTarget,
  Session,
  SessionActions,
  SessionContent,
} from "./session.types";
import { SessionActionsContext, SessionContext } from "./sessionContext";

/**
 * Reads a context of the session.
 * @param context The context.
 * @returns Its value.
 * @throws {Error} When the component is not inside a `SessionProvider`.
 */
function useProvided<Value>(context: Context<Value | null>): Value {
  const value = useContext(context);

  if (value === null) {
    throw new Error("A part of the graph is outside SessionProvider.");
  }
  return value;
}

/**
 * Reads the session.
 * @returns What there is to show and what the user chose.
 */
function useSession(): Session {
  return useProvided(SessionContext);
}

/**
 * Reads what there is once the project has an analysis. The frame mounts the filters, the inspector and the view only then, so none of them has to know what to show without one.
 * @returns The analysis, its graph and the selection.
 * @throws {Error} When there is no graph to show.
 */
function useReadyContent(): Extract<SessionContent, { status: "ready" }> {
  const { content } = useSession();

  if (content.status !== "ready") {
    throw new Error(
      `The graph has nothing to read while its session is ${content.status}. Only the frame decides what is mounted without a graph.`
    );
  }
  return content;
}

/**
 * Reads what there is to show, for the component that decides what is mounted.
 * @returns That the project is being evaluated for the first time, why its config cannot be read, or its graph.
 */
export function useSessionContent(): SessionContent {
  return useSession().content;
}

/**
 * Reads the graph of the project with the current options. The component is mounted only when there is one.
 * @returns The graph, the same object until the analysis or the options change.
 */
export function useGraph(): ProjectGraph {
  return useReadyContent().graph;
}

/**
 * Reads the last analysis of the project. The component is mounted only when there is one.
 * @returns The analysis.
 */
export function useAnalysis(): ProjectAnalysis {
  return useReadyContent().analysis;
}

/**
 * Reads what the user has selected. The component is mounted only when there is a graph.
 * @returns The node or the edge as the graph has it, or `null` when nothing is selected or the graph has no longer what was.
 */
export function useSelection(): SelectedItem | null {
  return useReadyContent().selection;
}

/**
 * Reads whether what is shown is out of date.
 * @returns Whether the project has changed since the evaluation of what is shown.
 */
export function useIsStale(): boolean {
  return useSession().isStale;
}

/**
 * Reads what the graph shows of the project.
 * @returns The options, without the ones that have their default value.
 */
export function useGraphOptions(): GraphOptions {
  return useSession().options;
}

/**
 * Reads which node the user has just opened or closed, for the view to keep it in sight.
 * @returns The node and what was done to it, a new object each time, or `null` when the options changed in another way since then or there is a new analysis.
 */
export function useToggledNode(): ToggledNode | null {
  return useSession().toggledNode;
}

/**
 * Reads which view the user has chosen.
 * @returns The id of the view, or `null` until the user chooses one.
 */
export function useViewId(): string | null {
  return useSession().viewId;
}

/**
 * Reads when the graph animates what changes.
 * @returns The setting, which is `auto` until the user chooses another.
 */
export function useAnimations(): AnimationsSetting {
  return useSession().animations;
}

/**
 * Reads how to ask the host to open a file or a dependency.
 * @returns The function, the same one in every render, or `undefined` when the host opens nothing: the component then offers no way to open.
 */
export function useOpenTarget(): OpenTarget | undefined {
  return useSession().openTarget;
}

/**
 * Reads what the user can do. A component that only acts does not render again when the state changes.
 * @returns The actions, the same object in every render.
 */
export function useSessionActions(): SessionActions {
  return useProvided(SessionActionsContext);
}
