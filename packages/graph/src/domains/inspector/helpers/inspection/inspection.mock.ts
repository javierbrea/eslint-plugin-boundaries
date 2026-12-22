import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import type {
  PolicySummary,
  ProjectAnalysis,
  ProjectDependencyTarget,
} from "@boundaries/analysis";
import { aggregateProject } from "@boundaries/graph-data";
import type { GraphOptions, ProjectGraph } from "@boundaries/graph-data";

import { findSelection } from "@/domains/session/helpers/selection";
import type { GraphSelection } from "@/domains/session/helpers/selection";
import { SMALL_ANALYSIS } from "@/shared/testing/analyses";

import { inspect } from "./inspection";
import type {
  EdgeInspection,
  Inspection,
  NodeInspection,
  OverviewInspection,
} from "./inspection.types";

const PRICE = "src/components/Price/index.ts";
const FORMAT = "src/helpers/format/index.ts";
/** Another file of the element of `PRICE`, and each of them imports the other one */
const TITLE = "src/components/Price/title.ts";
/** A file that the project does not have */
const GONE = "src/helpers/gone/index.ts";
const REACT = { kind: "external", name: "react" } as const;

/** The dependencies of the odd project: the file that has each one, what its statement writes and what it points to */
const ODD_DEPENDENCIES: readonly (readonly [
  from: string,
  source: string,
  target: ProjectDependencyTarget,
])[] = [
  [PRICE, "../../helpers/format", { kind: "file", path: FORMAT }],
  [FORMAT, "../../components/Price", { kind: "file", path: PRICE }],
  [PRICE, "./Missing", { kind: "external", name: "./Missing" }],
  [PRICE, "../../helpers/gone", { kind: "file", path: GONE }],
  [FORMAT, "react", REACT],
  [FORMAT, "react", REACT],
  [PRICE, "./title", { kind: "file", path: TITLE }],
  [TITLE, ".", { kind: "file", path: PRICE }],
];

/**
 * Evaluates a project with what the small one does not have.
 * @returns The analysis of the project.
 */
function evaluateOddProject(): ProjectAnalysis {
  const analysis = evaluateProject(
    analyzeConfig({
      settings: {
        "boundaries/elements": [
          { type: "component", pattern: "components/*" },
          { type: "helper", pattern: "helpers/*" },
        ],
      },
      rules: {
        "boundaries/dependencies": [
          2,
          {
            default: "disallow",
            policies: [
              {
                from: { element: { type: "component" } },
                allow: { to: { element: { type: "helper" } } },
              },
              {
                from: { element: { type: "helper" } },
                disallow: { to: { element: { type: "component" } } },
                message: "{{#if}}",
              },
            ],
          },
        ],
      },
    }),
    {
      files: [PRICE, TITLE, FORMAT],
      dependencies: ODD_DEPENDENCIES.map(([from, source, target]) => ({
        from,
        target,
        source,
        syntax: "import",
        importKind: "value",
        specifiers: [],
      })),
    }
  );

  return {
    ...analysis,
    policies: analysis.policies.map((policy) =>
      policy.index === 0
        ? ({ ...policy, name: "components use helpers" } as PolicySummary)
        : policy
    ),
  };
}

/** The analysis of a project with what the small one does not have: a policy with a name, a dependency that is disallowed with no known policy because its message fails to render, modules that nothing resolves, a dependency on a file that the project does not have, two dependencies of one file on one module, and two files of an element that import each other */
export const ODD_ANALYSIS: ProjectAnalysis = evaluateOddProject();

/** What is inspected, when it is not the small project as the pane shows it at first */
export type InspectionChanges = {
  /** The analysis; the one of the small project when it is not given */
  readonly analysis?: ProjectAnalysis;
  /** How to aggregate it */
  readonly options?: GraphOptions;
};

/**
 * Inspects something of a project, as the pane does.
 * @param selection What is selected.
 * @param changes What is inspected, when it is not the small project.
 * @param changes.analysis The analysis of the project.
 * @param changes.options How to aggregate it.
 * @returns What there is to tell, and the graph that it comes from.
 * @throws When the graph does not have what is selected, which would be a mistake of the spec.
 */
function inspectSelection(
  selection: GraphSelection | null,
  { analysis = SMALL_ANALYSIS, options = {} }: InspectionChanges
): Inspection {
  const graph: ProjectGraph = aggregateProject(analysis, options);
  const item = findSelection(graph, selection);

  if (selection !== null && item === null) {
    throw new Error(
      `The graph has no ${selection.kind} "${selection.id}". It has ${[...graph.nodes, ...graph.edges].map(({ id }) => id).join(", ")}`
    );
  }
  return inspect(graph, analysis, item);
}

/**
 * Sums up a project.
 * @param changes What is inspected, when it is not the small project.
 * @returns What the inspector tells when nothing is selected.
 */
export function inspectOverview(
  changes: InspectionChanges = {}
): OverviewInspection {
  return inspectSelection(null, changes) as OverviewInspection;
}

/**
 * Inspects a node.
 * @param id The id of the node.
 * @param changes What is inspected, when it is not the small project.
 * @returns What the inspector tells of it.
 */
export function inspectNodeOf(
  id: string,
  changes: InspectionChanges = {}
): NodeInspection {
  return inspectSelection({ kind: "node", id }, changes) as NodeInspection;
}

/**
 * Inspects an edge.
 * @param id The id of the edge.
 * @param changes What is inspected, when it is not the small project.
 * @returns What the inspector tells of it.
 */
export function inspectEdgeOf(
  id: string,
  changes: InspectionChanges = {}
): EdgeInspection {
  return inspectSelection({ kind: "edge", id }, changes) as EdgeInspection;
}
