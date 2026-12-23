import type { ProjectAnalysis } from "@boundaries/analysis";
import type { GraphOptions } from "@boundaries/graph-data";

import {
  EMPTY_ANALYSIS,
  SMALL_ANALYSIS,
  evaluateSmallProject,
} from "@/shared/testing/analyses";

import { getFilterMenus } from "./filterMenus";
import type { FilterMenu, MenuFilter } from "./filterOptions.types";

/** The small project with three file descriptors, two of which share their category, to tell the categories from the descriptors */
const CATEGORIES_ANALYSIS = evaluateSmallProject({
  files: [
    { category: "test", pattern: "**/*.spec.ts" },
    { category: "entry", pattern: "**/index.ts" },
    { category: "test", pattern: "**/*.test.ts" },
  ],
});

/** The small project with only the dependencies inside an element, so it has one relationship */
const INTERNAL_ANALYSIS: ProjectAnalysis = {
  ...SMALL_ANALYSIS,
  dependencies: SMALL_ANALYSIS.dependencies.filter(
    ({ description }) => description?.dependency.relationship.to === "internal"
  ),
};

/**
 * Finds the menu of a filter.
 * @param filter The filter.
 * @param options The options of the graph.
 * @param analysis The analysis.
 * @returns The menu.
 * @throws When the filter has no menu.
 */
function getMenu(
  filter: MenuFilter,
  options: GraphOptions = {},
  analysis: ProjectAnalysis = CATEGORIES_ANALYSIS
): FilterMenu {
  const { main, more } = getFilterMenus(analysis, options);
  const menu = [...main, ...more].find((other) => other.filter === filter);

  if (menu === undefined) {
    throw new Error(`There is no menu of ${filter}`);
  }
  return menu;
}

/**
 * Reads what a menu lists.
 * @param menu The menu.
 * @returns The label of each option.
 */
function getLabels(menu: FilterMenu): string[] {
  return menu.options.map(({ label }) => label);
}

/**
 * Reads what a menu has checked.
 * @param menu The menu.
 * @returns The label of each option that is checked.
 */
function getCheckedLabels(menu: FilterMenu): string[] {
  return menu.options
    .filter(({ id }) => menu.selected.includes(id))
    .map(({ label }) => label);
}

/**
 * Leaves checked some options of a menu, as the user does.
 * @param menu The menu.
 * @param labels The labels of the options.
 * @param options The options of the graph.
 * @returns The new options of the graph.
 */
function check(
  menu: FilterMenu,
  labels: readonly string[],
  options: GraphOptions = {}
): GraphOptions {
  const ids = menu.options
    .filter(({ label }) => labels.includes(label))
    .map(({ id }) => id);

  return menu.change(ids)(options);
}

describe("filterMenus", () => {
  it("should have the verdict and the external modules in the first row, and the others in the second one", () => {
    // Act
    const { main, more } = getFilterMenus(CATEGORIES_ANALYSIS, {});

    // Assert
    expect(main.map(({ label }) => label)).toEqual([
      "Verdict",
      "External modules",
    ]);
    expect(more.map(({ label }) => label)).toEqual([
      "Policy",
      "Import",
      "Syntax",
      "Relationship",
      "File categories",
    ]);
  });

  it.each<[MenuFilter, readonly string[]]>([
    ["verdicts", ["Allowed", "Disallowed", "Not checked", "Not evaluated"]],
    ["externals", ["one node", "one per module", "hidden"]],
    [
      "policies",
      ["policy 0", "policy 1", "policy 2", "policy 3", "policy 4", "default"],
    ],
    ["importKinds", ["Values", "Types only"]],
    ["syntaxes", ["import", "export … from", "require()", "import()"]],
    ["relationships", ["internal", "no relationship"]],
    ["hiddenFileCategories", ["test", "entry"]],
  ])("should offer in %s what the project has of it", (filter, labels) => {
    // Act
    const menu = getMenu(filter);

    // Assert
    expect(getLabels(menu)).toEqual(labels);
  });

  it("should give each option of a menu another id", () => {
    // Act
    const { main, more } = getFilterMenus(CATEGORIES_ANALYSIS, {});
    const repeated = [...main, ...more].filter(
      ({ options }) =>
        new Set(options.map(({ id }) => id)).size < options.length
    );

    // Assert
    expect(repeated).toEqual([]);
  });

  it("should name a policy as the config does", () => {
    // Arrange
    const [first, ...others] = SMALL_ANALYSIS.policies;
    const named = { ...first, name: "shell" };

    // Act
    const menu = getMenu(
      "policies",
      {},
      { ...SMALL_ANALYSIS, policies: [named, ...others] }
    );

    // Assert
    expect(getLabels(menu).slice(0, 2)).toEqual(["shell", "policy 1"]);
  });

  it("should list the relationships in the same order whatever the one of the dependencies", () => {
    // Arrange
    const [described] = SMALL_ANALYSIS.dependencies.filter(
      ({ description }) => description !== undefined
    );
    const relate = (to: "child" | "ancestor" | null) =>
      ({
        ...described,
        description: {
          ...described.description,
          dependency: {
            ...described.description?.dependency,
            relationship: { from: null, to },
          },
        },
      }) as typeof described;

    // Act
    const menu = getMenu(
      "relationships",
      {},
      {
        ...SMALL_ANALYSIS,
        dependencies: [relate(null), relate("ancestor"), relate("child")],
      }
    );

    // Assert
    expect(getLabels(menu)).toEqual(["child", "ancestor", "no relationship"]);
  });

  it("should count a dependency that is not described as one with no relationship", () => {
    // Arrange
    const dependencies = SMALL_ANALYSIS.dependencies
      .filter(
        ({ description }) =>
          description?.dependency.relationship.to === "internal"
      )
      .flatMap((result) => [result, { ...result, description: undefined }]);

    // Act
    const menu = getMenu(
      "relationships",
      {},
      { ...SMALL_ANALYSIS, dependencies }
    );

    // Assert
    expect(getLabels(menu)).toEqual(["internal", "no relationship"]);
  });

  describe("what is checked", () => {
    it("should be everything by default, and one node of external modules", () => {
      // Act
      const { main, more } = getFilterMenus(CATEGORIES_ANALYSIS, {});
      const [verdicts, externals] = main;

      // Assert
      [verdicts, ...more].forEach((menu) => {
        expect(getCheckedLabels(menu)).toEqual(getLabels(menu));
        expect(menu.isMultiple).toBe(true);
      });

      expect(getCheckedLabels(externals)).toEqual(["one node"]);
      expect(externals.isMultiple).toBe(false);
      expect([...main, ...more].some((menu) => menu.isHighlighted)).toBe(false);
    });

    it.each<[MenuFilter, GraphOptions, readonly string[]]>([
      ["verdicts", { verdicts: ["disallowed"] }, ["Disallowed"]],
      ["externals", { externals: "hidden" }, ["hidden"]],
      ["policies", { policies: [1, null] }, ["policy 1", "default"]],
      ["policies", { policies: [0] }, ["policy 0"]],
      ["importKinds", { importKinds: ["type"] }, ["Types only"]],
      ["syntaxes", { syntaxes: [] }, []],
      ["relationships", { relationships: [null] }, ["no relationship"]],
      ["hiddenFileCategories", { hiddenFileCategories: ["test"] }, ["entry"]],
    ])(
      "should be in %s what %j keeps, and the menu stands out",
      (filter, options, labels) => {
        // Act
        const menu = getMenu(filter, options);

        // Assert
        expect(getCheckedLabels(menu)).toEqual(labels);
        expect(menu.isHighlighted).toBe(true);
      }
    );

    it.each<[MenuFilter, GraphOptions, readonly string[]]>([
      ["policies", { policies: [7, 1] }, ["policy 1"]],
      ["policies", { policies: [7] }, []],
      ["relationships", { relationships: ["child"] }, []],
      [
        "hiddenFileCategories",
        { hiddenFileCategories: ["gone"] },
        ["test", "entry"],
      ],
    ])(
      "should leave out of %s a value of %j that the project does not have",
      (filter, options, labels) => {
        // Act
        const menu = getMenu(filter, options);

        // Assert
        expect(getCheckedLabels(menu)).toEqual(labels);
        expect(menu.selected).toHaveLength(labels.length);
      }
    );
  });

  describe("change", () => {
    it.each<[MenuFilter, readonly string[], GraphOptions]>([
      [
        "verdicts",
        ["Disallowed", "Not checked"],
        { verdicts: ["disallowed", "not-checked"] },
      ],
      ["verdicts", [], { verdicts: [] }],
      ["externals", ["one per module"], { externals: "by-module" }],
      ["externals", ["hidden"], { externals: "hidden" }],
      ["policies", ["policy 0", "default"], { policies: [0, null] }],
      ["policies", ["default"], { policies: [null] }],
      ["importKinds", ["Values"], { importKinds: ["value"] }],
      [
        "syntaxes",
        ["export … from", "import()"],
        { syntaxes: ["export-from", "dynamic-import"] },
      ],
      ["relationships", ["no relationship"], { relationships: [null] }],
      ["relationships", ["internal"], { relationships: ["internal"] }],
      ["hiddenFileCategories", ["entry"], { hiddenFileCategories: ["test"] }],
      ["hiddenFileCategories", [], { hiddenFileCategories: ["test", "entry"] }],
    ])("should set in %s that only %j are kept", (filter, labels, expected) => {
      // Arrange
      const options: GraphOptions = { pathGlob: "src/**" };

      // Act
      const changed = check(getMenu(filter, options), labels, options);

      // Assert
      expect(changed).toStrictEqual({ pathGlob: "src/**", ...expected });
    });

    it.each<[MenuFilter, GraphOptions]>([
      ["verdicts", { verdicts: ["allowed"] }],
      ["policies", { policies: [null] }],
      ["importKinds", { importKinds: ["type"] }],
      ["syntaxes", { syntaxes: ["import"] }],
      ["relationships", { relationships: [null] }],
      ["hiddenFileCategories", { hiddenFileCategories: ["test"] }],
    ])(
      "should remove the filter of %s when every option is checked",
      (filter, set) => {
        // Arrange
        const options: GraphOptions = { ...set, minWeight: 2 };
        const menu = getMenu(filter, options);

        // Act
        const changed = check(menu, getLabels(menu), options);

        // Assert
        expect(changed).toStrictEqual({ minWeight: 2 });
      }
    );

    it("should remove the filter of the external modules when they are one node", () => {
      // Arrange
      const options: GraphOptions = { externals: "hidden", minWeight: 2 };

      // Act
      const changed = check(
        getMenu("externals", options),
        ["one node"],
        options
      );

      // Assert
      expect(changed).toStrictEqual({ minWeight: 2 });
    });

    it("should drop a value that the project does not have when the user changes the filter", () => {
      // Arrange
      const options: GraphOptions = { relationships: ["child"] };

      // Act
      const changed = check(
        getMenu("relationships", options),
        ["internal"],
        options
      );

      // Assert
      expect(changed).toStrictEqual({ relationships: ["internal"] });
    });
  });

  describe("the menu of the external modules", () => {
    it("should be left out when the files are grouped by module origin, which ignores it, whatever it has", () => {
      // Arrange
      const options: GraphOptions = {
        groupBy: { kind: "module-origin" },
        externals: "hidden",
      };

      // Act
      const { main } = getFilterMenus(SMALL_ANALYSIS, options);

      // Assert
      expect(main.map(({ label }) => label)).toEqual(["Verdict"]);
    });

    it("should be there with any other group, and have what it had", () => {
      // Arrange
      const options: GraphOptions = {
        groupBy: { kind: "element" },
        externals: "hidden",
      };

      // Act
      const menu = getMenu("externals", options);

      // Assert
      expect(getCheckedLabels(menu)).toEqual(["hidden"]);
      expect(menu.isHighlighted).toBe(true);
    });
  });

  describe("a menu with nothing to choose", () => {
    it("should be left out when the project has fewer than two values of it", () => {
      // Act
      const { main, more } = getFilterMenus(EMPTY_ANALYSIS, {});

      // Assert
      expect(main.map(({ label }) => label)).toEqual([
        "Verdict",
        "External modules",
      ]);
      expect(more.map(({ label }) => label)).toEqual(["Import", "Syntax"]);
    });

    it("should be left out when the project has only one value of it", () => {
      // Act
      const { more } = getFilterMenus(INTERNAL_ANALYSIS, {});

      // Assert
      expect(more.map(({ label }) => label)).toEqual([
        "Policy",
        "Import",
        "Syntax",
        "File categories",
      ]);
    });

    it("should not be the one of the file categories of a project with only one", () => {
      // Act
      const menu = getMenu("hiddenFileCategories", {}, SMALL_ANALYSIS);

      // Assert
      expect(getLabels(menu)).toEqual(["test"]);
      expect(getCheckedLabels(menu)).toEqual(["test"]);
      expect(check(menu, [])).toStrictEqual({ hiddenFileCategories: ["test"] });
    });
  });

  describe("a menu with too few options whose filter is set", () => {
    it.each<
      [
        project: string,
        analysis: ProjectAnalysis,
        kept: GraphOptions["relationships"],
        labels: readonly string[],
        checked: readonly string[],
      ]
    >([
      ["another value", INTERNAL_ANALYSIS, [null], ["internal"], []],
      [
        "only the value that is kept",
        INTERNAL_ANALYSIS,
        ["internal"],
        ["internal"],
        ["internal"],
      ],
    ])(
      "should be shown and counted in a project with %s",
      (_project, analysis, relationships, labels, checked) => {
        // Arrange
        const options: GraphOptions = { relationships };

        // Act
        const { moreCount } = getFilterMenus(analysis, options);
        const menu = getMenu("relationships", options, analysis);

        // Assert
        expect(getLabels(menu)).toEqual(labels);
        expect(getCheckedLabels(menu)).toEqual(checked);
        expect(menu.isHighlighted).toBe(true);
        expect(moreCount).toBe(1);
      }
    );

    it("should be neither shown nor counted in a project with no value of it, because it would open an empty box", () => {
      // Arrange
      const options: GraphOptions = {
        relationships: ["internal"],
        syntaxes: ["import"],
      };

      // Act
      const { more, moreCount } = getFilterMenus(EMPTY_ANALYSIS, options);

      // Assert
      expect(more.map(({ label }) => label)).toEqual(["Import", "Syntax"]);
      expect(moreCount).toBe(1);
    });

    it("should remove the filter when every option is checked, whatever the filter kept", () => {
      // Arrange
      const options: GraphOptions = { relationships: [null, "child"] };
      const menu = getMenu("relationships", options, INTERNAL_ANALYSIS);

      // Act
      const changed = check(menu, getLabels(menu), options);

      // Assert
      expect(changed).toStrictEqual({});
    });
  });

  describe("moreCount", () => {
    it.each<[string, GraphOptions, number]>([
      ["none is set", {}, 0],
      [
        "only filters of the first row are set",
        {
          verdicts: ["allowed"],
          externals: "hidden",
          minWeight: 2,
          pathGlob: "src/**",
        },
        0,
      ],
      ["one is set, whatever it keeps", { syntaxes: [] }, 1],
      [
        "all are set",
        {
          verdicts: ["allowed"],
          policies: [null],
          importKinds: ["value"],
          syntaxes: ["import"],
          relationships: [null],
          hiddenFileCategories: ["test"],
        },
        5,
      ],
    ])(
      "should count the filters of the second row when %s",
      (_case, options, count) => {
        // Act
        const { moreCount } = getFilterMenus(CATEGORIES_ANALYSIS, options);

        // Assert
        expect(moreCount).toBe(count);
      }
    );
  });
});
