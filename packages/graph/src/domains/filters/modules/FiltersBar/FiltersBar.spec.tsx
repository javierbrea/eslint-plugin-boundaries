import type { ProjectAnalysis } from "@boundaries/analysis";
import type { GraphOptions, ProjectGraph } from "@boundaries/graph-data";
import { ThemeRoot } from "@boundaries/ui-kit";
import { act } from "@testing-library/react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { useGraph } from "@/domains/session/data/session";
import { renderInSession } from "@/domains/session/data/session/session.mock";
import type { SessionRender } from "@/domains/session/data/session/session.mock";
import {
  EMPTY_ANALYSIS,
  OTHER_POLICIES_ANALYSIS,
  SMALL_ANALYSIS,
  evaluateSmallProject,
} from "@/shared/testing/analyses";

import { FiltersBar } from "./FiltersBar";
import type { FILTER_MENU_TEST_IDS } from "./FiltersBar.constants";
import { FiltersBarPom } from "./FiltersBar.pom";

const NODE_ID = "element-type:component";
/** An element inside that node */
const CHILD_ID = `${NODE_ID}>element:src/components/Price`;
/** The same element, grouped by element */
const ELEMENT_ID = "element:src/components/Price";
/** The group of the external modules, which each have one dependency */
const EXTERNALS_ID = "external-modules";

/** The small project with two file categories, so that the user can hide one and not the other */
const CATEGORIES_ANALYSIS = evaluateSmallProject({
  files: [
    { category: "test", pattern: "**/*.spec.ts" },
    { category: "entry", pattern: "**/index.ts" },
  ],
});

/** The small project with only the dependencies inside an element, so it has one relationship */
const INTERNAL_ANALYSIS: ProjectAnalysis = {
  ...SMALL_ANALYSIS,
  dependencies: SMALL_ANALYSIS.dependencies.filter(
    ({ description }) => description?.dependency.relationship.to === "internal"
  ),
};

/** The small project without its element type `helper` */
const NO_HELPER_ANALYSIS = evaluateSmallProject({
  elements: [
    { type: "app", pattern: "app" },
    { type: "module", pattern: "modules/*" },
    { type: "component", pattern: "components/*" },
  ],
});

/** What a spec gets from the filters it renders */
type Page = SessionRender & {
  /** The page object of the filters, with the second row open when the project has one */
  readonly bar: FiltersBarPom;
  /** The options that the session has now */
  readonly getOptions: () => GraphOptions;
  /** The graph that the session has now */
  readonly getGraph: () => ProjectGraph;
};

/**
 * Renders the filters in a session.
 * @param options The options that the session starts with.
 * @param analysis The analysis of the project.
 * @returns The page object of the filters, the session and its options.
 */
function renderBar(
  options: GraphOptions = {},
  analysis: ProjectAnalysis = CATEGORIES_ANALYSIS
): Page {
  const session = renderInSession(
    <ThemeRoot>
      <FiltersBar />
    </ThemeRoot>,
    { evaluation: { status: "current", analysis } }
  );
  const bar = new FiltersBarPom();

  session.actions.changeOptions(() => options);
  bar.layout.toggleMore();

  return {
    ...session,
    bar,
    getOptions: () => session.session.current.options,
    getGraph: () => {
      const { content } = session.session.current;

      if (content.status !== "ready") {
        throw new Error("The session has no graph");
      }
      return content.graph;
    },
  };
}

describe("FiltersBar", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should render its root", () => {
    // Arrange
    const { bar } = renderBar();

    // Act
    const { isRendered } = bar;

    // Assert
    expect(isRendered).toBe(true);
  });

  it("should not render again with what contains it, as each time that the host renders the graph", () => {
    // Arrange
    const renderParent: (() => void)[] = [];
    /**
     * Contains the filters, and gives the spec how to render them again.
     * @returns The filters.
     */
    function Parent(): ReactNode {
      const [, setRenders] = useState(0);

      useEffect(() => {
        renderParent.push(() => setRenders((renders) => renders + 1));
      }, []);
      return <FiltersBar />;
    }
    const graphReads = jest.spyOn(
      jest.requireActual<{ useGraph: typeof useGraph }>(
        "@/domains/session/data/session/session.hooks"
      ),
      "useGraph"
    );
    renderInSession(
      <ThemeRoot>
        <Parent />
      </ThemeRoot>
    );
    const { length: readsBefore } = graphReads.mock.calls;

    // Act
    act(() => renderParent[0]());

    // Assert
    expect(readsBefore).toBeGreaterThan(0);
    expect(graphReads).toHaveBeenCalledTimes(readsBefore);
  });

  describe("the controls", () => {
    it("should be in order in the first row, and say what is in force", () => {
      // Arrange
      const { bar } = renderBar();

      // Act
      const { rowTexts, isNamedGroup } = bar.layout;

      // Assert
      expect(isNamedGroup).toBe(true);
      expect(rowTexts).toEqual([
        "Group by element type",
        "Verdict all",
        "External modules one node",
        "Min. dependencies",
        "Path",
        "Fewer filters",
        "",
      ]);
    });

    it("should be in order in the second row", () => {
      // Arrange
      const { bar } = renderBar();

      // Act
      const { moreText } = bar.layout;

      // Assert
      expect(moreText).toBe(
        [
          "Policy all",
          "Import all",
          "Syntax all",
          "Relationship all",
          "File categories all",
        ].join("")
      );
    });

    it("should have the name and the role that assistive technology reads", () => {
      // Arrange
      const { bar } = renderBar();

      // Act
      const { groupBy, minWeight, path } = bar;

      // Assert
      expect(groupBy.isButtonNamed("Group by element type")).toBe(true);
      expect(bar.menu("verdicts").isButtonNamed("Verdict all")).toBe(true);
      expect(bar.menu("policies").isButtonNamed("Policy all")).toBe(true);
      expect(minWeight.isFieldNamed("spinbutton", "Min. dependencies")).toBe(
        true
      );
      expect(path.isFieldNamed("textbox", "Path")).toBe(true);
    });

    it("should leave out the lists with nothing to choose", () => {
      // Arrange
      const { bar } = renderBar({}, EMPTY_ANALYSIS);

      // Act
      const { moreText } = bar.layout;

      // Assert
      expect(moreText).toBe("Import allSyntax all");
    });
  });

  describe("the group by", () => {
    it("should group by what the user picks, with every node closed and the filters as they are", () => {
      // Arrange
      const { bar, getOptions } = renderBar({
        expanded: [NODE_ID],
        minWeight: 2,
      });
      bar.groupBy.open();

      // Act
      bar.groupBy.pick("captured “component”");

      // Assert
      expect(getOptions()).toStrictEqual({
        groupBy: { kind: "captured-value", key: "component" },
        minWeight: 2,
      });
      expect(bar.groupBy.choice).toBe("captured “component”");
      expect(bar.groupBy.isHighlighted).toBe(false);
    });

    it("should offer the keys that the elements of the project capture", () => {
      // Arrange
      const { bar } = renderBar();

      // Act
      bar.groupBy.open();

      // Assert
      expect(bar.groupBy.optionLabels).toEqual([
        "element type",
        "element",
        "captured “component”",
        "captured “domain”",
        "file category",
        "module origin",
        "folder",
      ]);
    });
  });

  describe("the menus", () => {
    it.each<
      [
        filter: keyof typeof FILTER_MENU_TEST_IDS,
        label: string,
        options: GraphOptions,
        choice: string,
      ]
    >([
      [
        "verdicts",
        "Allowed",
        { verdicts: ["disallowed", "not-checked", "not-evaluated"] },
        "3 of 4",
      ],
      ["externals", "hidden", { externals: "hidden" }, "hidden"],
      ["policies", "default", { policies: [0, 1, 2, 3, 4] }, "5 of 6"],
      ["policies", "policy 0", { policies: [1, 2, 3, 4, null] }, "5 of 6"],
      ["importKinds", "Values", { importKinds: ["type"] }, "Types only"],
      [
        "syntaxes",
        "require()",
        { syntaxes: ["import", "export-from", "dynamic-import"] },
        "3 of 4",
      ],
      [
        "relationships",
        "no relationship",
        { relationships: ["internal"] },
        "internal",
      ],
      [
        "relationships",
        "internal",
        { relationships: [null] },
        "no relationship",
      ],
      [
        "hiddenFileCategories",
        "test",
        { hiddenFileCategories: ["test"] },
        "entry",
      ],
    ])(
      "should write %s when the user picks %s",
      (filter, label, options, choice) => {
        // Arrange
        const { bar, getOptions } = renderBar();
        const menu = bar.menu(filter);
        const { isHighlighted } = menu;
        menu.open();

        // Act
        menu.pick(label);

        // Assert
        expect(getOptions()).toStrictEqual(options);
        expect(menu.choice).toBe(choice);
        expect(isHighlighted).toBe(false);
        expect(menu.isHighlighted).toBe(true);
      }
    );

    it.each<
      [
        filter: keyof typeof FILTER_MENU_TEST_IDS,
        label: string,
        options: GraphOptions,
      ]
    >([
      ["externals", "one node", { externals: "by-module" }],
      ["policies", "default", { policies: [0, 1, 2, 3, 4] }],
      ["relationships", "no relationship", { relationships: ["internal"] }],
      ["hiddenFileCategories", "test", { hiddenFileCategories: ["test"] }],
    ])(
      "should remove %s when the user picks %s and it is the default again",
      (filter, label, options) => {
        // Arrange
        const { bar, getOptions } = renderBar(options);
        const menu = bar.menu(filter);
        menu.open();

        // Act
        menu.pick(label);

        // Assert
        expect(getOptions()).toStrictEqual({});
        expect(menu.isHighlighted).toBe(false);
      }
    );

    it("should follow a new analysis with other policies, which removes the filter", () => {
      // Arrange
      const { bar, receive } = renderBar({ policies: [0] });
      const menu = bar.menu("policies");
      const { choice } = menu;

      // Act
      receive({ status: "current", analysis: OTHER_POLICIES_ANALYSIS });

      // Assert
      expect(choice).toBe("policy 0");
      expect(menu.choice).toBe("all");
      expect(menu.isHighlighted).toBe(false);
    });
  });

  describe("the external modules when the files are grouped by module origin, which ignores them", () => {
    it("should have no menu and be no filter to clear, and keep what they had", () => {
      // Arrange
      const { bar, getOptions } = renderBar({ externals: "hidden" });
      const { actionLabels } = bar.layout;
      bar.groupBy.open();

      // Act
      bar.groupBy.pick("module origin");

      // Assert
      expect(actionLabels).toEqual(["Clear filters"]);
      expect(bar.menu("externals").isRendered).toBe(false);
      expect(bar.layout.actionLabels).toEqual([]);
      expect(getOptions()).toStrictEqual({
        groupBy: { kind: "module-origin" },
        externals: "hidden",
      });
    });

    it("should have their menu again, with what they had, in the next group", () => {
      // Arrange
      const { bar } = renderBar({
        groupBy: { kind: "module-origin" },
        externals: "hidden",
      });
      const menu = bar.menu("externals");
      bar.groupBy.open();

      // Act
      bar.groupBy.pick("element");

      // Assert
      expect(menu.choice).toBe("hidden");
      expect(menu.isHighlighted).toBe(true);
      expect(bar.layout.actionLabels).toEqual(["Clear filters"]);
    });

    it("should lose what they had when the user removes another filter with the button that clears them all", () => {
      // Arrange
      const { bar, getOptions } = renderBar({
        groupBy: { kind: "module-origin" },
        externals: "hidden",
        minWeight: 2,
      });

      // Act
      bar.layout.clearFilters();

      // Assert
      expect(getOptions()).toStrictEqual({
        groupBy: { kind: "module-origin" },
      });
      expect(bar.layout.actionLabels).toEqual([]);
    });
  });

  describe("the minimum of dependencies", () => {
    it("should write the number, remove it with 1, and say that a disallowed edge stays", () => {
      // Arrange
      const { bar, getOptions } = renderBar();
      const { minWeight } = bar;

      // Act
      minWeight.type("3");
      minWeight.blur();
      const { isHighlighted } = minWeight;
      const written = getOptions();
      minWeight.type("1");
      minWeight.blur();

      // Assert
      expect(written).toStrictEqual({ minWeight: 3 });
      expect(isHighlighted).toBe(true);
      expect(getOptions()).toStrictEqual({});
      expect(minWeight.isHighlighted).toBe(false);
      expect(minWeight.description).toBe(
        "Hides the edges with fewer dependencies than this number, but never an edge with a disallowed one."
      );
    });

    it("should keep the number in force when the user leaves the field empty", () => {
      // Arrange
      const { bar, getOptions } = renderBar({ minWeight: 3 });
      const { minWeight } = bar;

      // Act
      minWeight.type("");
      const { value: typed } = minWeight;
      minWeight.blur();

      // Assert
      expect(typed).toBe("");
      expect(minWeight.value).toBe("3");
      expect(getOptions()).toStrictEqual({ minWeight: 3 });
    });

    it("should never hide an edge with a disallowed dependency, as its help says", () => {
      // Arrange
      const { bar, getGraph } = renderBar();
      const { minWeight } = bar;

      // Act
      minWeight.type("999");
      minWeight.blur();
      const { edges } = getGraph();

      // Assert
      expect(edges.map(({ verdicts }) => verdicts.disallowed)).toEqual([1, 1]);
    });
  });

  describe("the path", () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("should write the glob once the user stops typing, and aggregate the project only then", () => {
      // Arrange
      const { bar, getGraph, getOptions } = renderBar();
      const before = getGraph();

      // Act
      bar.path.type("src/");
      bar.path.type("src/modules/**");
      const typing = getGraph();
      act(() => jest.advanceTimersByTime(300));

      // Assert
      expect(typing).toBe(before);
      expect(getGraph()).not.toBe(before);
      expect(getOptions()).toStrictEqual({ pathGlob: "src/modules/**" });
      expect(bar.path.isHighlighted).toBe(true);
    });

    it("should match whole paths, as its help says", () => {
      // Arrange
      const { bar, getGraph } = renderBar();

      // Act
      bar.path.type("src/modules");
      bar.path.pressKey("Enter");
      const { files: folderAlone } = getGraph().metrics;
      bar.path.type("src/modules/**");
      bar.path.pressKey("Enter");

      // Assert
      expect(folderAlone).toBe(0);
      expect(getGraph().metrics.files).toBe(3);
      expect(bar.path.description).toBe(
        "Keeps the files whose whole path matches this glob: src/domains/session matches nothing, and src/domains/session/** matches everything in that folder."
      );
    });

    it("should take the longest glob that the field takes", () => {
      // Arrange
      const { bar, getOptions } = renderBar();
      const longest = "a".repeat(Number(bar.path.limits.maxLength));

      // Act
      bar.path.type(longest);
      bar.path.pressKey("Enter");

      // Assert
      expect(longest).toHaveLength(1000);
      expect(getOptions()).toStrictEqual({ pathGlob: longest });
    });
  });

  describe("the button of the second row", () => {
    it("should count the filters of that row that are set", () => {
      // Arrange
      const { bar } = renderBar({
        verdicts: ["allowed"],
        policies: [null],
        hiddenFileCategories: ["test"],
      });

      // Act
      const { moreLabel, isMoreHighlighted } = bar.layout;

      // Assert
      expect(moreLabel).toBe("Fewer filters (2)");
      expect(isMoreHighlighted).toBe(true);
    });
  });

  describe("the buttons at the end", () => {
    it("should be there with a node that is open and with a filter that is set", () => {
      // Arrange
      const { bar, actions } = renderBar();
      const { actionLabels: atFirst } = bar.layout;

      // Act
      actions.setExpanded(NODE_ID, true);
      const { actionLabels: withNode } = bar.layout;
      actions.changeOptions(() => ({ groupBy: { kind: "element" } }));
      const { actionLabels: withGroup } = bar.layout;
      actions.changeOptions(() => ({ externals: "hidden" }));

      // Assert
      expect(atFirst).toEqual([]);
      expect(withNode).toEqual(["Collapse all"]);
      expect(withGroup).toEqual([]);
      expect(bar.layout.actionLabels).toEqual(["Clear filters"]);
    });

    it("should close every node and keep the group and the filters", () => {
      // Arrange
      const { bar, getOptions } = renderBar({
        groupBy: { kind: "element" },
        expanded: [NODE_ID, "gone"],
        minWeight: 2,
      });

      // Act
      bar.layout.collapseAll();

      // Assert
      expect(getOptions()).toStrictEqual({
        groupBy: { kind: "element" },
        minWeight: 2,
      });
      expect(bar.layout.actionLabels).toEqual(["Clear filters"]);
    });

    it("should remove every filter and keep the group and the nodes that are open", () => {
      // Arrange
      const { bar, getOptions } = renderBar({
        groupBy: { kind: "element" },
        expanded: [ELEMENT_ID],
        verdicts: ["allowed"],
        externals: "hidden",
        policies: [null],
        minWeight: 2,
        pathGlob: "src/**",
      });

      // Act
      bar.layout.clearFilters();

      // Assert
      expect(getOptions()).toStrictEqual({
        groupBy: { kind: "element" },
        expanded: [ELEMENT_ID],
      });
      expect(bar.layout.actionLabels).toEqual(["Collapse all"]);
      expect(bar.layout.moreLabel).toBe("Fewer filters");
      expect([bar.minWeight.value, bar.path.value]).toEqual(["1", ""]);
    });

    it("should not close every node when the only one that is left open is inside one that is closed", () => {
      // Arrange
      const { bar, actions, getOptions } = renderBar({
        expanded: [NODE_ID, CHILD_ID],
      });
      const { actionLabels } = bar.layout;

      // Act
      actions.setExpanded(NODE_ID, false);

      // Assert
      expect(actionLabels).toEqual(["Collapse all"]);
      expect(bar.layout.actionLabels).toEqual([]);
      expect(getOptions()).toStrictEqual({ expanded: [CHILD_ID] });
    });

    it("should not close every node when a new analysis does not have the one that was open", () => {
      // Arrange
      const { bar, receive, getOptions } = renderBar({
        expanded: ["element-type:helper"],
      });
      const { actionLabels } = bar.layout;

      // Act
      receive({ status: "current", analysis: NO_HELPER_ANALYSIS });

      // Assert
      expect(actionLabels).toEqual(["Collapse all"]);
      expect(bar.layout.actionLabels).toEqual([]);
      expect(getOptions()).toStrictEqual({ expanded: ["element-type:helper"] });
    });

    it("should close the external modules that are open when the minimum of dependencies takes them out of the graph", () => {
      // Arrange
      const { bar, actions, getGraph, getOptions } = renderBar({
        expanded: [EXTERNALS_ID],
      });
      const getIds = () => getGraph().nodes.map(({ id }) => id);
      const idsBefore = getIds();

      // Act
      actions.changeOptions((options) => ({ ...options, minWeight: 2 }));
      const ids = getIds();
      const { actionLabels } = bar.layout;
      bar.layout.collapseAll();

      // Assert
      expect(idsBefore).toContain(EXTERNALS_ID);
      expect(ids).not.toContain(EXTERNALS_ID);
      expect(actionLabels).toEqual(["Collapse all", "Clear filters"]);
      expect(getOptions()).toStrictEqual({ minWeight: 2 });
    });
  });

  describe("a list with too few options", () => {
    it("should be shown when it is the one of the file categories, whose files the user can hide", () => {
      // Arrange
      const { bar, getOptions } = renderBar({}, SMALL_ANALYSIS);
      const menu = bar.menu("hiddenFileCategories");
      const { choice } = menu;
      menu.open();

      // Act
      menu.pick("test");
      const hidden = getOptions();
      const { choice: hiddenChoice } = menu;
      menu.pick("test");

      // Assert
      expect([choice, hiddenChoice, menu.choice]).toEqual([
        "all",
        "none",
        "all",
      ]);
      expect(hidden).toStrictEqual({ hiddenFileCategories: ["test"] });
      expect(getOptions()).toStrictEqual({});
    });

    it("should be shown while its filter is set, and say that it keeps nothing of what the project has", () => {
      // Arrange
      const { bar, receive } = renderBar({ relationships: [null] });
      const menu = bar.menu("relationships");
      const { choice } = menu;

      // Act
      receive({ status: "current", analysis: INTERNAL_ANALYSIS });

      // Assert
      expect(choice).toBe("no relationship");
      expect(menu.choice).toBe("none");
      expect(menu.isHighlighted).toBe(true);
      expect(bar.layout.moreLabel).toBe("Fewer filters (1)");
    });

    it("should leave the page when the project has nothing of it, and leave its filter to the button that clears them all", () => {
      // Arrange
      const { bar, receive, getOptions } = renderBar({ relationships: [null] });
      const menu = bar.menu("relationships");
      const { isRendered: isRenderedBefore } = menu;

      // Act
      receive({ status: "current", analysis: EMPTY_ANALYSIS });
      const { isRendered } = menu;
      const { moreLabel, actionLabels } = bar.layout;
      const options = getOptions();
      bar.layout.clearFilters();

      // Assert
      expect([isRenderedBefore, isRendered]).toEqual([true, false]);
      expect(moreLabel).toBe("Fewer filters");
      expect(actionLabels).toEqual(["Clear filters"]);
      expect(options).toStrictEqual({ relationships: [null] });
      expect(getOptions()).toStrictEqual({});
    });

    it("should leave the page when the user checks every option, and give the focus to the first filter", () => {
      // Arrange
      const { bar, receive, getOptions } = renderBar({ relationships: [null] });
      const menu = bar.menu("relationships");
      receive({ status: "current", analysis: INTERNAL_ANALYSIS });
      menu.open();

      // Act
      menu.pick("internal");

      // Assert
      expect(getOptions()).toStrictEqual({});
      expect(menu.isRendered).toBe(false);
      expect(bar.groupBy.isFocused).toBe(true);
      expect(bar.layout.moreLabel).toBe("Fewer filters");
    });
  });
});
