/// <reference types="vite/client" />
import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import type { Project } from "@boundaries/analysis";

import type { GraphEvaluation } from "../src";
import { SMALL_ANALYSIS } from "../src/shared/testing/analyses";

/** Something that a host can pass to the graph */
export type HarnessCase = {
  /** Identifies the case among the others */
  readonly id: string;
  /** Its name in the list */
  readonly label: string;
  /** What the host passes, one after the other. The last one stays, unless the case loads another one */
  readonly evaluations: readonly [GraphEvaluation, ...GraphEvaluation[]];
  /** Loads what the host passes after them, when the case is chosen */
  readonly load?: () => Promise<GraphEvaluation>;
  /** Whether it cannot be chosen */
  readonly isDisabled?: boolean;
};

/** Reads the large project. There is none until `createFixture.mjs` writes its file, which git ignores */
const [loadLargeProject] = Object.values(
  import.meta.glob<Project>("./fixtures/project.json", { import: "default" })
);

const CURRENT: GraphEvaluation = {
  status: "current",
  analysis: SMALL_ANALYSIS,
};

const STALE: GraphEvaluation = { status: "stale" };

/** What a host passes when it cannot read the config */
const INVALID: GraphEvaluation = {
  status: "invalid",
  problems: [
    {
      title: "The config is not valid JSON5",
      detail: "Line 14, column 9: a comma is missing.",
    },
    {
      title: "The default of the rule is neither allow nor disallow",
    },
  ],
};

/** The project that `createFixture.mjs` reads, or how to create it */
const LARGE_PROJECT: HarnessCase =
  loadLargeProject === undefined
    ? {
        id: "large",
        label: "Large project (create it with pnpm nx create:fixture graph)",
        evaluations: [STALE],
        isDisabled: true,
      }
    : {
        id: "large",
        label: "Large project",
        evaluations: [STALE],
        load: async () => {
          const { config, files, dependencies } = await loadLargeProject();

          return {
            status: "current",
            analysis: evaluateProject(analyzeConfig(config), {
              files,
              dependencies,
            }),
          };
        },
      };

/** The cases of the harness. The first one is on screen at the start */
export const CASES: readonly [HarnessCase, ...HarnessCase[]] = [
  { id: "small", label: "Small project", evaluations: [CURRENT] },
  LARGE_PROJECT,
  { id: "loading", label: "Loading", evaluations: [STALE] },
  {
    id: "out-of-date",
    label: "Out of date",
    evaluations: [CURRENT, STALE],
  },
  {
    id: "invalid",
    label: "Invalid config",
    evaluations: [INVALID],
  },
  {
    id: "invalid-out-of-date",
    label: "Invalid config, out of date",
    evaluations: [INVALID, STALE],
  },
];
