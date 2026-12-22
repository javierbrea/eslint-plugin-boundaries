import type { ProjectAnalysis } from "@boundaries/analysis";
import type { GraphOptions, ProjectGraph } from "@boundaries/graph-data";

import type {
  GraphConfigProblem,
  GraphEvaluation,
  GraphTarget,
} from "@/contract";
import type {
  GraphSelection,
  SelectedItem,
} from "@/domains/session/helpers/selection";

/** The node that the user has just opened or closed */
export type ToggledNode = {
  /** The id of the node */
  readonly id: string;
  /** Whether it was opened */
  readonly isExpanded: boolean;
};

/** What the provider keeps between renders */
export type SessionState = {
  /** The last evaluation that the host passed */
  readonly evaluation: GraphEvaluation | null;
  /** Why the config cannot be read, when the last evaluation that was not `stale` said so. A `stale` one keeps them */
  readonly problems: readonly GraphConfigProblem[] | null;
  /** The last analysis. An invalid config does not remove it, so that the next one is compared with the one that the options were chosen for */
  readonly analysis: ProjectAnalysis | null;
  /** What the graph shows of the project, without the options that have their default value */
  readonly options: GraphOptions;
  /** What the user has selected, which the graph may not have */
  readonly selection: GraphSelection | null;
  /** The node that the user has just opened or closed, until the options change in any other way or there is a new analysis */
  readonly toggledNode: ToggledNode | null;
  /** The id of the view that the user has chosen, or `null` until then */
  readonly viewId: string | null;
};

/** Changes the options: it takes the current ones and returns the new ones, or the same object to change nothing */
export type OptionsTransition = (options: GraphOptions) => GraphOptions;

/** Asks the host to open a file or a dependency */
export type OpenTarget = (target: GraphTarget) => void;

/** What there is to show: that the project is being evaluated for the first time, why its config cannot be read, or its graph */
export type SessionContent =
  | { readonly status: "loading" }
  | {
      readonly status: "invalid";
      /** Why the config cannot be read, in the order they are shown */
      readonly problems: readonly GraphConfigProblem[];
    }
  | {
      readonly status: "ready";
      /** The last analysis of the project */
      readonly analysis: ProjectAnalysis;
      /** The graph of that analysis with the current options */
      readonly graph: ProjectGraph;
      /** What the user has selected, as the graph has it, or `null` when nothing is selected or the graph does not have it */
      readonly selection: SelectedItem | null;
    };

/** What the hooks read */
export type Session = Pick<
  SessionState,
  "options" | "toggledNode" | "viewId"
> & {
  /** What there is to show */
  readonly content: SessionContent;
  /** Whether the project has changed since the evaluation of what there is to show */
  readonly isStale: boolean;
  /** Asks the host to open something, or `undefined` when the host opens nothing */
  readonly openTarget: OpenTarget | undefined;
};

/** What the user does, as functions that are the same in every render */
export type SessionActions = {
  /** Changes the options with a transition of `@/domains/session/helpers/graphOptions` */
  readonly changeOptions: (transition: OptionsTransition) => void;
  /** Opens or closes a node, and keeps it as the one just toggled */
  readonly setExpanded: (id: string, isExpanded: boolean) => void;
  /** Selects a node or an edge, or nothing with `null` */
  readonly select: (selection: GraphSelection | null) => void;
  /** Shows a view */
  readonly showView: (viewId: string) => void;
};
