import { aggregateProject } from "@boundaries/graph-data";
import type { GraphOptions } from "@boundaries/graph-data";

import type { GroupSize } from "@/shared/helpers/groupSize";
import { SMALL_ANALYSIS } from "@/shared/testing/analyses";

import { inspect } from "./inspection";
import {
  ODD_ANALYSIS,
  inspectEdgeOf,
  inspectNodeOf,
  inspectOverview,
} from "./inspection.mock";
import type { InspectedDependency, InspectedEdge } from "./inspection.types";

const COMPONENT = "element-type:component";
const BUTTON = "element-type:component>element:src/components/Button";
const PRICE = "element-type:component>element:src/components/Price";

/** The list of a node that has the edges that end at it, by the end of theirs that it is */
const LISTS = [
  ["from", "dependsOn"],
  ["to", "usedBy"],
] as const;

/**
 * Sums up a list of edges.
 * @param edges The edges.
 * @returns The id of each one, its dependencies and what they say together.
 */
function sumUpEdges(edges: readonly InspectedEdge[]): string[] {
  return edges.map(
    ({ id, disallowed, total, state }) =>
      `${id}: ${disallowed} of ${total}, ${state}`
  );
}

/**
 * Sums up a list of dependencies.
 * @param dependencies The dependencies.
 * @returns What each one imports, its verdict and the index of the policy that decided it.
 */
function sumUpDependencies(
  dependencies: readonly InspectedDependency[]
): string[] {
  return dependencies.map(
    ({ result, policy }) =>
      `${result.dependency.source}: ${result.verdict.status} by ${policy === undefined ? "nobody" : policy.index}`
  );
}

describe("Inspection", () => {
  describe("inspect", () => {
    it.each<[string, GraphOptions]>([
      ["closed", {}],
      ["with a node open", { expanded: [COMPONENT] }],
      ["with a node open inside another", { expanded: [COMPONENT, PRICE] }],
      [
        "with only the local modules open",
        {
          groupBy: { kind: "module-origin" },
          expanded: ["module-origin:local"],
        },
      ],
    ])(
      "should reach every edge from its two nodes, and every dependency of the project from an edge or from the node that holds it, with the graph %s",
      (_case, options) => {
        // Arrange
        const graph = aggregateProject(SMALL_ANALYSIS, options);
        const inspections = graph.nodes.map(({ id }) =>
          inspectNodeOf(id, { options })
        );

        // Act
        const listed = inspections.flatMap((inspection) =>
          LISTS.flatMap(([end, list]) =>
            inspection[list]
              .filter((edge) => edge[end].id === inspection.node.id)
              .map(({ id }) => `${id} by its "${end}"`)
          )
        );
        const reached = new Set(
          [
            ...graph.edges.map(
              ({ id }) => inspectEdgeOf(id, { options }).dependencies
            ),
            ...inspections.map(({ inside }) => inside),
          ].flatMap((dependencies) => dependencies.map(({ result }) => result))
        );

        // Assert
        expect(new Set(listed)).toStrictEqual(
          new Set(
            graph.edges.flatMap(({ id }) => [
              `${id} by its "from"`,
              `${id} by its "to"`,
            ])
          )
        );
        expect(reached).toStrictEqual(new Set(SMALL_ANALYSIS.dependencies));
      }
    );

    describe("with nothing selected", () => {
      it("should list the edges with a disallowed dependency", () => {
        // Act
        const { disallowed } = inspectOverview();

        // Assert
        expect(sumUpEdges(disallowed)).toStrictEqual([
          "element-type:component|element-type:module: 1 of 1, disallowed",
          "element-type:helper|element-type:component: 1 of 1, disallowed",
        ]);
      });

      it("should list each pair of nodes that depend on each other once, with the dependencies of both directions and the edge that needs more attention", () => {
        // Act
        const { pairs } = inspectOverview();

        // Assert
        expect(sumUpEdges(pairs)).toStrictEqual([
          "element-type:component|element-type:module: 1 of 3, disallowed",
          "element-type:helper|element-type:component: 1 of 2, disallowed",
        ]);
        expect(pairs.map(({ from, to }) => [from.key, to.key])).toStrictEqual([
          ["component", "module"],
          ["helper", "component"],
        ]);
      });

      it("should say that a pair is in both directions when nothing of it is disallowed", () => {
        // Arrange
        const graph = aggregateProject(SMALL_ANALYSIS, {
          groupBy: { kind: "captured-value", key: "domain" },
        });

        // Act
        const inspection = inspect(graph, SMALL_ANALYSIS, null);

        // Assert
        expect(inspection).toMatchObject({
          kind: "overview",
          pairs: expect.arrayContaining([
            expect.objectContaining({
              from: expect.objectContaining({ key: "auth" }),
              to: expect.objectContaining({ key: "cart" }),
              total: 2,
              disallowed: 0,
              state: "mutual",
            }),
          ]),
        });
      });

      it("should list the policies that decide nothing and the unknown files of the project", () => {
        // Act
        const { unusedPolicies, unknownFiles } = inspectOverview();

        // Assert
        expect(unusedPolicies.map(({ index }) => index)).toStrictEqual([4]);
        expect(unknownFiles).toStrictEqual(["scripts/release.ts"]);
      });
    });

    describe("with a node selected", () => {
      it("should list its edges in each direction, the ones that need attention first and then the ones with more dependencies", () => {
        // Act
        const { dependsOn, usedBy } = inspectNodeOf(COMPONENT);

        // Assert
        expect(sumUpEdges(dependsOn)).toStrictEqual([
          "element-type:component|element-type:module: 1 of 1, disallowed",
          "element-type:component|element-type:helper: 0 of 1, mutual",
          "element-type:component|external-modules: 0 of 1, undecided",
        ]);
        expect(sumUpEdges(usedBy)).toStrictEqual([
          "element-type:helper|element-type:component: 1 of 1, disallowed",
          "element-type:module|element-type:component: 0 of 2, mutual",
        ]);
      });

      it("should order the edges by their dependencies when none is disallowed", () => {
        // Act
        const { dependsOn } = inspectNodeOf("element-type:component", {
          analysis: ODD_ANALYSIS,
        });

        // Assert
        expect(sumUpEdges(dependsOn)).toStrictEqual([
          "element-type:component|element-type:helper: 0 of 2, mutual",
          "element-type:component|unresolved-modules: 0 of 1, undecided",
        ]);
      });

      it("should say that an edge in one direction with something allowed is allowed", () => {
        // Act
        const { dependsOn } = inspectNodeOf("element-type:app");

        // Assert
        expect(sumUpEdges(dependsOn)).toStrictEqual([
          "element-type:app|element-type:module: 0 of 2, allowed",
        ]);
      });

      it("should say that an edge is mutual when there is another one in the other direction, even when the rule checks none of its dependencies", () => {
        // Arrange
        const type = "element-type:component";
        const element = `${type}>element:src/components/Price`;
        const price = `${element}>file:src/components/Price/index.ts`;
        const title = `${element}>file:src/components/Price/title.ts`;

        // Act
        const { dependsOn } = inspectNodeOf(title, {
          analysis: ODD_ANALYSIS,
          options: { expanded: [type, element] },
        });

        // Assert
        expect(sumUpEdges(dependsOn)).toStrictEqual([
          `${title}|${price}: 0 of 1, mutual`,
        ]);
      });

      it("should list the edges that cross the border of an expanded one, and not the ones between what it holds", () => {
        // Arrange
        const options = { expanded: [COMPONENT, PRICE] };
        const file = `${PRICE}>file:src/components/Price/index.ts`;

        // Act
        const { dependsOn, usedBy } = inspectNodeOf(COMPONENT, { options });

        // Assert
        expect(sumUpEdges(dependsOn)).toStrictEqual([
          `${BUTTON}|element-type:module: 1 of 1, disallowed`,
          `${file}|element-type:helper: 0 of 1, mutual`,
          `${file}|external-modules: 0 of 1, undecided`,
        ]);
        expect(sumUpEdges(usedBy)).toStrictEqual([
          `element-type:helper|${file}: 1 of 1, disallowed`,
          `element-type:module|${BUTTON}: 0 of 1, mutual`,
          `element-type:module|${file}: 0 of 1, allowed`,
        ]);
      });

      it("should list every dependency between what it holds, whether it is open or not", () => {
        // Act
        const before = inspectNodeOf("element-type:module");
        const after = inspectNodeOf("element-type:module", {
          options: { expanded: ["element-type:module"] },
        });

        // Assert
        expect(sumUpDependencies(before.inside)).toStrictEqual([
          "../cart: allowed by 1",
          "../auth: allowed by 1",
          "./total: not-checked by nobody",
        ]);
        expect(after.inside).toStrictEqual(before.inside);
      });

      it("should list the disallowed dependencies first, and the others in the order of the project", () => {
        // Arrange
        const options: GraphOptions = {
          groupBy: { kind: "folder", depth: 1 },
        };

        // Act
        const { inside } = inspectNodeOf("folder:src", { options });

        // Assert
        expect(sumUpDependencies(inside)).toStrictEqual([
          "../../components/Price: disallowed by 3",
          "../../modules/cart: disallowed by null",
          "../modules/auth: allowed by 0",
          "../modules/cart: allowed by 0",
          "../../components/Price: allowed by 1",
          "../../components/Button: allowed by 1",
          "../../helpers/format: allowed by 2",
          "../cart: allowed by 1",
          "../auth: allowed by 1",
          "./total: not-checked by nobody",
          ".: not-checked by nobody",
        ]);
      });

      it.each<[string, string, GraphOptions, GroupSize]>([
        ["the files of a group", COMPONENT, {}, { unit: "files", count: 3 }],
        [
          "the files of the group with no key",
          "element-type",
          {},
          { unit: "files", count: 2 },
        ],
        [
          "one file",
          `${PRICE}>file:src/components/Price/index.ts`,
          { expanded: [COMPONENT, PRICE] },
          { unit: "files", count: 1 },
        ],
        [
          "the external modules",
          "external-modules",
          {},
          { unit: "modules", count: 2 },
        ],
        [
          "one external module",
          "external-module:react",
          { externals: "by-module" },
          { unit: "modules", count: 1 },
        ],
        [
          "one core module",
          "core-module:node:fs",
          { externals: "by-module" },
          { unit: "modules", count: 1 },
        ],
        [
          "the modules of an origin",
          "module-origin:external",
          { groupBy: { kind: "module-origin" } },
          { unit: "modules", count: 1 },
        ],
        [
          "the files of the local origin",
          "module-origin:local",
          { groupBy: { kind: "module-origin" } },
          { unit: "files", count: 10 },
        ],
      ])("should count %s", (_case, id, options, expected) => {
        // Act
        const { size } = inspectNodeOf(id, { options });

        // Assert
        expect(size).toStrictEqual(expected);
      });

      it.each<[string, string, readonly string[], GroupSize]>([
        [
          "the modules that nothing resolves",
          "unresolved-modules",
          [],
          { unit: "modules", count: 1 },
        ],
        [
          "a module that nothing resolves",
          "unresolved-modules>unresolved-module:src/components/Price/Missing",
          ["unresolved-modules"],
          { unit: "modules", count: 1 },
        ],
        [
          "no file of an element that the project does not have",
          "element-type:helper>element:src/helpers/gone",
          ["element-type:helper"],
          { unit: "files", count: 0 },
        ],
      ])("should count %s", (_case, id, expanded, expected) => {
        // Act
        const { size } = inspectNodeOf(id, {
          analysis: ODD_ANALYSIS,
          options: { expanded },
        });

        // Assert
        expect(size).toStrictEqual(expected);
      });

      it("should have a path when it is a file", () => {
        // Act
        const { path } = inspectNodeOf(
          `${PRICE}>file:src/components/Price/index.ts`,
          { options: { expanded: [COMPONENT, PRICE] } }
        );

        // Assert
        expect(path).toBe("src/components/Price/index.ts");
      });

      it("should have no path when it is an element with a single file", () => {
        // Act
        const { node, path } = inspectNodeOf(BUTTON, {
          options: { expanded: [COMPONENT] },
        });

        // Assert
        expect(node.files).toHaveLength(1);
        expect(path).toBeUndefined();
      });

      it("should have no path when it is a file that the project does not have", () => {
        // Arrange
        const helper = "element-type:helper";
        const gone = `${helper}>element:src/helpers/gone`;

        // Act
        const { node, path } = inspectNodeOf(
          `${gone}>file:src/helpers/gone/index.ts`,
          { analysis: ODD_ANALYSIS, options: { expanded: [helper, gone] } }
        );

        // Assert
        expect(node.kind).toBe("file");
        expect(path).toBeUndefined();
      });
    });

    describe("with an edge selected", () => {
      it("should give its ends and the edge in the other direction", () => {
        // Act
        const { edge, from, to, opposite } = inspectEdgeOf(
          "element-type:component|element-type:module"
        );

        // Assert
        expect(edge.id).toBe("element-type:component|element-type:module");
        expect(from.key).toBe("component");
        expect(to.key).toBe("module");
        expect(opposite?.id).toBe("element-type:module|element-type:component");
      });

      it("should give no opposite edge when there is none", () => {
        // Act
        const { opposite } = inspectEdgeOf(
          "element-type:app|element-type:module"
        );

        // Assert
        expect(opposite).toBeUndefined();
      });

      it("should give the policy that decided each dependency, with the name that the analysis has for it", () => {
        // Act
        const { dependencies } = inspectEdgeOf(
          "element-type:component|element-type:helper",
          { analysis: ODD_ANALYSIS }
        );

        // Assert
        expect(dependencies.map(({ policy }) => policy)).toStrictEqual([
          expect.objectContaining({ index: 0, name: "components use helpers" }),
          expect.objectContaining({ index: 0, name: "components use helpers" }),
        ]);
      });

      it.each([
        [
          "the default decided it",
          "element-type:component|element-type:module",
          SMALL_ANALYSIS,
          ["../../modules/cart: disallowed by null"],
        ],
        [
          "nothing checks it",
          "element-type:component|external-modules",
          SMALL_ANALYSIS,
          ["react: not-checked by nobody"],
        ],
        [
          "the analysis does not know which one did",
          "element-type:helper|element-type:component",
          ODD_ANALYSIS,
          ["../../components/Price: disallowed by nobody"],
        ],
      ])(
        "should tell the policy of a dependency when %s",
        (_case, id, analysis, expected) => {
          // Act
          const { dependencies } = inspectEdgeOf(id, { analysis });

          // Assert
          expect(sumUpDependencies(dependencies)).toStrictEqual(expected);
        }
      );
    });
  });
});
