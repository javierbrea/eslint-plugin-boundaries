import type { ProjectAnalysis } from "@boundaries/analysis";
import { aggregateProject } from "@boundaries/graph-data";
import type { GraphGroupBy, GraphOptions } from "@boundaries/graph-data";

import {
  EMPTY_ANALYSIS,
  OTHER_POLICIES_ANALYSIS,
  SMALL_ANALYSIS,
  SMALL_PROJECT_POLICIES,
  evaluateSmallProject,
} from "@/shared/testing/analyses";

import {
  adjustToAnalysis,
  clearFilter,
  clearFilters,
  collapseAll,
  hasFilters,
  setExpanded,
  setExternals,
  setGroupBy,
  setHiddenFileCategories,
  setListFilter,
  setMinWeight,
  setPathGlob,
  usesExternals,
} from "./graphOptions";
import type { GraphFilter, NamedPolicySummary } from "./graphOptions.types";

const NODE_ID = "element-type:component";
const OTHER_NODE_ID = "element-type:module";

const FILTERS: Required<Pick<GraphOptions, GraphFilter>> = {
  verdicts: ["disallowed"],
  policies: [0, null],
  importKinds: ["type"],
  syntaxes: ["import"],
  relationships: [null],
  hiddenFileCategories: ["test"],
  pathGlob: "src/**",
  externals: "hidden",
  minWeight: 2,
};

/**
 * Names some policies of the small project, as an analysis will do with the ones that have a name in the config.
 * @param names The name of the policy in each position.
 * @param analysis The analysis.
 * @returns The analysis with the names.
 */
function namePolicies(
  names: readonly (string | undefined)[],
  analysis: ProjectAnalysis
): ProjectAnalysis {
  const policies: readonly NamedPolicySummary[] = analysis.policies.map(
    (policy, index) => ({ ...policy, name: names[index] })
  );
  return { ...analysis, policies };
}

describe("GraphOptions", () => {
  describe("setGroupBy", () => {
    it.each<GraphGroupBy>([
      { kind: "element" },
      { kind: "captured-value", key: "domain" },
      { kind: "folder", depth: 3 },
    ])("should group by %j", (groupBy) => {
      // Act
      const options = setGroupBy({}, groupBy);

      // Assert
      expect(options).toEqual({ groupBy });
    });

    it("should leave out the element type, which is the default", () => {
      // Act
      const options = setGroupBy(
        { groupBy: { kind: "element" }, pathGlob: "src/**" },
        { kind: "element-type" }
      );

      // Assert
      expect(options).toStrictEqual({ pathGlob: "src/**" });
    });

    it("should empty the expanded nodes, because the new groups are others", () => {
      // Act
      const options = setGroupBy(
        { expanded: [NODE_ID], pathGlob: "src/**" },
        { kind: "element" }
      );

      // Assert
      expect(options).toStrictEqual({
        groupBy: { kind: "element" },
        pathGlob: "src/**",
      });
    });
  });

  describe("setListFilter", () => {
    it("should keep the values that the user checks", () => {
      // Act
      const options = setListFilter(
        {},
        "verdicts",
        ["allowed"],
        ["allowed", "disallowed"]
      );

      // Assert
      expect(options).toStrictEqual({ verdicts: ["allowed"] });
    });

    it("should keep an empty list, which keeps nothing", () => {
      // Act
      const options = setListFilter({}, "importKinds", [], ["value", "type"]);

      // Assert
      expect(options).toStrictEqual({ importKinds: [] });
    });

    it("should remove the filter when every value is kept, whatever their order", () => {
      // Act
      const options = setListFilter(
        { policies: [0], pathGlob: "src/**" },
        "policies",
        [null, 1, 0],
        [0, 1, null]
      );

      // Assert
      expect(options).toStrictEqual({ pathGlob: "src/**" });
    });

    it("should tell the values of a list with null, which is a value of it", () => {
      // Act
      const options = setListFilter(
        {},
        "relationships",
        ["child"],
        ["child", null]
      );

      // Assert
      expect(options).toStrictEqual({ relationships: ["child"] });
    });

    it("should return the same options when a filter that is not set keeps everything", () => {
      // Arrange
      const options: GraphOptions = { pathGlob: "src/**" };

      // Act
      const changed = setListFilter(
        options,
        "syntaxes",
        ["import"],
        ["import"]
      );

      // Assert
      expect(changed).toBe(options);
    });
  });

  describe("setHiddenFileCategories", () => {
    it("should hide the categories", () => {
      // Act
      const options = setHiddenFileCategories({}, ["test"]);

      // Assert
      expect(options).toStrictEqual({
        hiddenFileCategories: ["test"],
      });
    });

    it("should remove the filter when it hides none", () => {
      // Act
      const options = setHiddenFileCategories(
        { hiddenFileCategories: ["test"] },
        []
      );

      // Assert
      expect(options).toStrictEqual({});
    });
  });

  describe("setPathGlob", () => {
    it("should set the glob", () => {
      // Act
      const options = setPathGlob({}, "src/**");

      // Assert
      expect(options).toStrictEqual({ pathGlob: "src/**" });
    });

    it("should remove an empty glob", () => {
      // Act
      const options = setPathGlob({ pathGlob: "src/**" }, "");

      // Assert
      expect(options).toStrictEqual({});
    });
  });

  describe("setExternals", () => {
    it.each(["hidden", "by-module"] as const)("should set %s", (externals) => {
      // Act
      const options = setExternals({}, externals);

      // Assert
      expect(options).toStrictEqual({ externals });
    });

    it("should leave out one group for them all, which is the default", () => {
      // Act
      const options = setExternals({ externals: "hidden" }, "grouped");

      // Assert
      expect(options).toStrictEqual({});
    });
  });

  describe("setMinWeight", () => {
    it("should set a weight that drops some edge", () => {
      // Act
      const options = setMinWeight({}, 2);

      // Assert
      expect(options).toStrictEqual({ minWeight: 2 });
    });

    it.each([1, 0, -1, Number.NaN])(
      "should leave out %d, which drops no edge",
      (minWeight) => {
        // Act
        const options = setMinWeight({ minWeight: 5 }, minWeight);

        // Assert
        expect(options).toStrictEqual({});
      }
    );
  });

  describe("clearFilter", () => {
    it.each(Object.keys(FILTERS) as GraphFilter[])(
      "should remove %s and keep the other options",
      (filter) => {
        // Arrange
        const { [filter]: _removed, ...others } = FILTERS;

        // Act
        const options = clearFilter(
          { ...FILTERS, expanded: [NODE_ID] },
          filter
        );

        // Assert
        expect(options).toStrictEqual({ ...others, expanded: [NODE_ID] });
      }
    );

    it("should return the same options when the filter is not set", () => {
      // Arrange
      const options: GraphOptions = { pathGlob: "src/**" };

      // Act
      const changed = clearFilter(options, "verdicts");

      // Assert
      expect(changed).toBe(options);
    });
  });

  describe("clearFilters", () => {
    it("should remove every filter, and keep the group and the expanded nodes", () => {
      // Arrange
      const drawing: GraphOptions = {
        groupBy: { kind: "element" },
        expanded: [NODE_ID],
      };

      // Act
      const options = clearFilters({ ...FILTERS, ...drawing });

      // Assert
      expect(options).toStrictEqual(drawing);
    });

    it("should leave no option when there were only filters", () => {
      // Act
      const options = clearFilters(FILTERS);

      // Assert
      expect(options).toStrictEqual({});
    });

    it("should return the same options when no filter is set", () => {
      // Arrange
      const options: GraphOptions = { expanded: [NODE_ID] };

      // Act
      const changed = clearFilters(options);

      // Assert
      expect(changed).toBe(options);
    });

    it("should remove the external modules too when the group ignores them and another filter is set", () => {
      // Act
      const options = clearFilters({
        groupBy: { kind: "module-origin" },
        externals: "hidden",
        minWeight: 2,
      });

      // Assert
      expect(options).toStrictEqual({ groupBy: { kind: "module-origin" } });
    });

    it("should return the same options when only the external modules are set and the group ignores them", () => {
      // Arrange
      const options: GraphOptions = {
        groupBy: { kind: "module-origin" },
        externals: "hidden",
      };

      // Act
      const changed = clearFilters(options);

      // Assert
      expect(changed).toBe(options);
    });
  });

  describe("hasFilters", () => {
    it.each(Object.keys(FILTERS) as GraphFilter[])(
      "should say that there are filters when %s is set",
      (filter) => {
        // Act
        const isFiltered = hasFilters({ [filter]: FILTERS[filter] });

        // Assert
        expect(isFiltered).toBe(true);
      }
    );

    it.each<GraphOptions>([
      {},
      { groupBy: { kind: "element" }, expanded: [NODE_ID] },
      { groupBy: { kind: "module-origin" }, externals: "hidden" },
    ])("should say that there are none in %j", (options) => {
      // Act
      const isFiltered = hasFilters(options);

      // Assert
      expect(isFiltered).toBe(false);
    });

    it.each<GraphOptions>([
      { groupBy: { kind: "element" }, externals: "hidden" },
      {
        groupBy: { kind: "module-origin" },
        externals: "hidden",
        verdicts: ["disallowed"],
      },
    ])("should say that there are some in %j", (options) => {
      // Act
      const isFiltered = hasFilters(options);

      // Assert
      expect(isFiltered).toBe(true);
    });
  });

  describe("usesExternals", () => {
    it.each<[GraphGroupBy["kind"] | "nothing", GraphOptions]>([
      ["nothing", {}],
      ["element", { groupBy: { kind: "element" } }],
      ["folder", { groupBy: { kind: "folder" } }],
    ])(
      "should say that the option acts when it groups by %s",
      (_kind, options) => {
        // Arrange
        const getIds = (externals: GraphOptions["externals"]) =>
          aggregateProject(SMALL_ANALYSIS, { ...options, externals }).nodes.map(
            ({ id }) => id
          );

        // Act
        const isUsed = usesExternals(options);

        // Assert
        expect(isUsed).toBe(true);
        expect(getIds("hidden")).not.toEqual(getIds("grouped"));
      }
    );

    it("should say that it does not when it groups by module origin, where the graph is the same with any value", () => {
      // Arrange
      const options: GraphOptions = { groupBy: { kind: "module-origin" } };
      const [grouped, ...others] = (
        ["grouped", "by-module", "hidden"] as const
      ).map((externals) =>
        aggregateProject(SMALL_ANALYSIS, { ...options, externals })
      );

      // Act
      const isUsed = usesExternals(options);

      // Assert
      expect(isUsed).toBe(false);
      expect(others).toEqual([grouped, grouped]);
    });
  });

  describe("setExpanded", () => {
    it("should open a node after the ones that are open", () => {
      // Act
      const options = setExpanded({ expanded: [NODE_ID] }, OTHER_NODE_ID, true);

      // Assert
      expect(options).toStrictEqual({ expanded: [NODE_ID, OTHER_NODE_ID] });
    });

    it("should open the first node", () => {
      // Act
      const options = setExpanded({}, NODE_ID, true);

      // Assert
      expect(options).toStrictEqual({ expanded: [NODE_ID] });
    });

    it("should close a node and keep the others open", () => {
      // Act
      const options = setExpanded(
        { expanded: [NODE_ID, OTHER_NODE_ID] },
        NODE_ID,
        false
      );

      // Assert
      expect(options).toStrictEqual({ expanded: [OTHER_NODE_ID] });
    });

    it("should leave the option out when it closes the last one", () => {
      // Act
      const options = setExpanded({ expanded: [NODE_ID] }, NODE_ID, false);

      // Assert
      expect(options).toStrictEqual({});
    });

    it.each<[string, GraphOptions, boolean]>([
      ["open a node that is open", { expanded: [NODE_ID] }, true],
      ["close a node that is closed", { expanded: [OTHER_NODE_ID] }, false],
      ["close a node when none is open", {}, false],
    ])(
      "should return the same options when it is asked to %s",
      (_case, options, isExpanded) => {
        // Act
        const changed = setExpanded(options, NODE_ID, isExpanded);

        // Assert
        expect(changed).toBe(options);
      }
    );
  });

  describe("collapseAll", () => {
    it("should close every node and keep the other options", () => {
      // Act
      const options = collapseAll({
        expanded: [NODE_ID, OTHER_NODE_ID],
        minWeight: 2,
      });

      // Assert
      expect(options).toStrictEqual({ minWeight: 2 });
    });

    it("should return the same options when none is open", () => {
      // Arrange
      const options: GraphOptions = { minWeight: 2 };

      // Act
      const changed = collapseAll(options);

      // Assert
      expect(changed).toBe(options);
    });
  });

  describe("adjustToAnalysis", () => {
    const FILTERED: GraphOptions = { policies: [0], pathGlob: "src/**" };
    const WITHOUT_POLICIES: GraphOptions = { pathGlob: "src/**" };

    describe("the policies", () => {
      it("should keep the filter with the same list of policies", () => {
        // Act
        const options = adjustToAnalysis(
          FILTERED,
          SMALL_ANALYSIS,
          evaluateSmallProject()
        );

        // Assert
        expect(options).toBe(FILTERED);
      });

      it("should remove the filter when a policy is inserted before the filtered one", () => {
        // Act
        const options = adjustToAnalysis(
          FILTERED,
          SMALL_ANALYSIS,
          OTHER_POLICIES_ANALYSIS
        );

        // Assert
        expect(options).toStrictEqual(WITHOUT_POLICIES);
      });

      it.each([
        ["the last", SMALL_PROJECT_POLICIES.slice(0, -1)],
        ["the first", SMALL_PROJECT_POLICIES.slice(1)],
      ])(
        "should remove the filter when %s policy is removed",
        (_position, policies) => {
          // Act
          const options = adjustToAnalysis(
            FILTERED,
            SMALL_ANALYSIS,
            evaluateSmallProject({ policies })
          );

          // Assert
          expect(options).toStrictEqual(WITHOUT_POLICIES);
        }
      );

      it.each<[string, unknown]>([
        [
          "its action",
          {
            from: { element: { type: "app" } },
            disallow: { to: { element: { type: "module" } } },
          },
        ],
        [
          "what its from names",
          {
            from: { element: { type: "helper" } },
            allow: { to: { element: { type: "module" } } },
          },
        ],
        [
          "how many types its from names",
          {
            from: { element: { type: ["app", "helper"] } },
            allow: { to: { element: { type: "module" } } },
          },
        ],
        [
          "what its to names",
          {
            from: { element: { type: "app" } },
            allow: { to: { element: { type: "helper" } } },
          },
        ],
      ])(
        "should remove the filter when a policy with no name changes %s",
        (_change, edited) => {
          // Act
          const options = adjustToAnalysis(
            FILTERED,
            SMALL_ANALYSIS,
            evaluateSmallProject({
              policies: [edited, ...SMALL_PROJECT_POLICIES.slice(1)],
            })
          );

          // Assert
          expect(options).toStrictEqual(WITHOUT_POLICIES);
        }
      );

      it("should remove the filter when two policies change places", () => {
        // Arrange
        const [first, second, ...others] = SMALL_ANALYSIS.policies;
        const next = {
          ...SMALL_ANALYSIS,
          policies: [second, first, ...others],
        };

        // Act
        const options = adjustToAnalysis(FILTERED, SMALL_ANALYSIS, next);

        // Assert
        expect(options).toStrictEqual(WITHOUT_POLICIES);
      });

      it("should keep the filter when a policy with a name changes its selectors", () => {
        // Arrange
        const edited = evaluateSmallProject({
          policies: [
            {
              from: { element: { type: "app" } },
              allow: { to: { element: { type: ["module", "helper"] } } },
            },
            ...SMALL_PROJECT_POLICIES.slice(1),
          ],
        });

        // Act
        const options = adjustToAnalysis(
          FILTERED,
          namePolicies(["app"], SMALL_ANALYSIS),
          namePolicies(["app"], edited)
        );

        // Assert
        expect(options).toBe(FILTERED);
      });

      it.each<[string, readonly string[], readonly string[]]>([
        ["changes its name", ["app"], ["shell"]],
        ["gets a name", [], ["app"]],
        ["loses its name", ["app"], []],
      ])(
        "should remove the filter when a policy %s",
        (_change, previousNames, nextNames) => {
          // Act
          const options = adjustToAnalysis(
            FILTERED,
            namePolicies(previousNames, SMALL_ANALYSIS),
            namePolicies(nextNames, SMALL_ANALYSIS)
          );

          // Assert
          expect(options).toStrictEqual(WITHOUT_POLICIES);
        }
      );

      it("should remove the filter when there was no analysis to choose the policies from", () => {
        // Act
        const options = adjustToAnalysis(FILTERED, null, SMALL_ANALYSIS);

        // Assert
        expect(options).toStrictEqual(WITHOUT_POLICIES);
      });
    });

    describe("the captured key of the group", () => {
      const GROUPED: GraphOptions = {
        groupBy: { kind: "captured-value", key: "domain" },
        expanded: ["captured-value:cart"],
        pathGlob: "src/**",
      };

      it("should keep the group when some element captures the key", () => {
        // Act
        const options = adjustToAnalysis(
          GROUPED,
          SMALL_ANALYSIS,
          evaluateSmallProject()
        );

        // Assert
        expect(options).toBe(GROUPED);
      });

      it("should go back to the element types, with none expanded, when no element captures it", () => {
        // Arrange
        const next = evaluateSmallProject({
          elements: [
            { type: "app", pattern: "app" },
            { type: "module", pattern: "modules/*", capture: ["name"] },
          ],
        });

        // Act
        const options = adjustToAnalysis(GROUPED, SMALL_ANALYSIS, next);

        // Assert
        expect(options).toStrictEqual({ pathGlob: "src/**" });
      });

      it("should go back to the element types when the key is only the name of a property that every object inherits", () => {
        // Act
        const options = adjustToAnalysis(
          { groupBy: { kind: "captured-value", key: "toString" } },
          SMALL_ANALYSIS,
          SMALL_ANALYSIS
        );

        // Assert
        expect(options).toStrictEqual({});
      });

      it("should keep a group that captures nothing, whatever the project", () => {
        // Arrange
        const options: GraphOptions = {
          groupBy: { kind: "element" },
          expanded: ["element:src/app"],
        };

        // Act
        const adjusted = adjustToAnalysis(
          options,
          SMALL_ANALYSIS,
          EMPTY_ANALYSIS
        );

        // Assert
        expect(adjusted).toBe(options);
      });
    });

    describe("the hidden file categories", () => {
      it("should keep the ones that the project has", () => {
        // Arrange
        const options: GraphOptions = { hiddenFileCategories: ["test"] };

        // Act
        const adjusted = adjustToAnalysis(
          options,
          SMALL_ANALYSIS,
          evaluateSmallProject()
        );

        // Assert
        expect(adjusted).toBe(options);
      });

      it("should drop only the one that is gone", () => {
        // Act
        const options = adjustToAnalysis(
          { hiddenFileCategories: ["story", "test"] },
          SMALL_ANALYSIS,
          SMALL_ANALYSIS
        );

        // Assert
        expect(options).toStrictEqual({ hiddenFileCategories: ["test"] });
      });

      it("should remove the filter when all of them are gone", () => {
        // Act
        const options = adjustToAnalysis(
          { hiddenFileCategories: ["test"], pathGlob: "src/**" },
          SMALL_ANALYSIS,
          evaluateSmallProject({ files: [] })
        );

        // Assert
        expect(options).toStrictEqual({ pathGlob: "src/**" });
      });
    });
  });
});
