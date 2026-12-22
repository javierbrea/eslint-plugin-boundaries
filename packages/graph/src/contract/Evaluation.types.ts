import type { ProjectAnalysis } from "@boundaries/analysis";

/** Why the config of the project cannot be read */
export type GraphConfigProblem = {
  /** What is wrong, in a few words */
  readonly title: string;
  /** Where it is or how to fix it, when the host knows it */
  readonly detail?: string;
};

/** What the host knows about the evaluation of the project, each time it changes */
export type GraphEvaluation =
  | {
      /** The analysis is the one of the project as it is now */
      readonly status: "current";
      /** What `evaluateProject` returned for the project */
      readonly analysis: ProjectAnalysis;
    }
  | {
      /** The project has changed and there is no newer result: it is being evaluated again, or that evaluation stopped or failed. The graph keeps what it shows, which is the last graph or the problems of the config, and marks it as out of date, or says that it is loading when it had nothing yet */
      readonly status: "stale";
    }
  | {
      /** The config cannot be read, so there is no analysis */
      readonly status: "invalid";
      /** Why it cannot be read, in the order they are shown */
      readonly problems: readonly GraphConfigProblem[];
    };
