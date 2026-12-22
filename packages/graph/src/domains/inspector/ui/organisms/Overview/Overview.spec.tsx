import { renderInRoot } from "@boundaries/ui-kit/testing";

import {
  ODD_ANALYSIS,
  inspectOverview,
} from "@/domains/inspector/helpers/inspection/inspection.mock";
import type { InspectionChanges } from "@/domains/inspector/helpers/inspection/inspection.mock";
import { EMPTY_ANALYSIS } from "@/shared/testing/analyses";

import { Overview } from "./Overview";
import { OverviewPom } from "./Overview.pom";
import type { OverviewProps } from "./Overview.types";

/** What a spec gets from the overview it renders */
type Page = {
  /** The page object of the overview */
  readonly overview: OverviewPom;
  /** The spy of `onSelect` */
  readonly onSelect: jest.Mock;
};

/**
 * Renders the overview of a project.
 * @param changes What is inspected, when it is not the small project.
 * @param onOpen Called with what the user asks to open.
 * @returns The page object of the overview and its spy.
 */
function renderOverview(
  changes?: InspectionChanges,
  onOpen?: OverviewProps["onOpen"]
): Page {
  const onSelect = jest.fn();

  renderInRoot(
    <Overview
      inspection={inspectOverview(changes)}
      onSelect={onSelect}
      onOpen={onOpen}
    />
  );
  return { overview: new OverviewPom(), onSelect };
}

describe("Overview", () => {
  it("should say how to select something, and have the legend", () => {
    // Arrange
    const { overview } = renderOverview();

    // Act
    const { hint, legend } = overview;

    // Assert
    expect(hint).toBe(
      "Select a circle to see what it touches, or an edge to list its dependencies. The + of a circle shows what it holds."
    );
    expect(legend.isRendered).toBe(true);
  });

  it("should have a section for each thing that needs attention, with the edges open and the rest closed", () => {
    // Arrange
    const { overview } = renderOverview();

    // Act
    const { sectionLabels } = overview;
    const openSections = [
      "Disallowed",
      "In both directions",
      "Policies that decide nothing",
      "Unknown files",
    ].map((label) => overview.section(label).isOpen);

    // Assert
    expect(sectionLabels).toStrictEqual([
      "Disallowed (2)",
      "In both directions (2)",
      "Policies that decide nothing (1)",
      "Unknown files (1)",
    ]);
    expect(openSections).toStrictEqual([true, true, false, false]);
  });

  it("should leave out the sections with nothing", () => {
    // Arrange
    const { overview } = renderOverview({ analysis: EMPTY_ANALYSIS });

    // Act
    const { sectionLabels } = overview;

    // Assert
    expect(sectionLabels).toStrictEqual([]);
    expect(overview.hint).not.toBe("");
    expect(overview.legend.isRendered).toBe(true);
  });

  it("should list the edges with something disallowed, and select the one that is pressed", () => {
    // Arrange
    const { overview, onSelect } = renderOverview();
    const { list } = overview.section("Disallowed");

    // Act
    list.row("helper").press();

    // Assert
    expect(list.rows.map(({ texts }) => texts)).toStrictEqual([
      ["component → module", "1 of 1"],
      ["helper → component", "1 of 1"],
    ]);
    expect(onSelect.mock.calls).toStrictEqual([
      [{ kind: "edge", id: "element-type:helper|element-type:component" }],
    ]);
  });

  it("should list the pairs that depend on each other, and select an edge of the one that is pressed", () => {
    // Arrange
    const { overview, onSelect } = renderOverview();
    const { list } = overview.section("In both directions");

    // Act
    list.row("module").press();

    // Assert
    expect(list.rows.map(({ texts }) => texts)).toStrictEqual([
      ["component ↔ module", "1 of 3"],
      ["helper ↔ component", "1 of 2"],
    ]);
    expect(onSelect.mock.calls).toStrictEqual([
      [{ kind: "edge", id: "element-type:component|element-type:module" }],
    ]);
  });

  it("should list the policies that decide nothing, as text", () => {
    // Arrange
    const { overview } = renderOverview({}, jest.fn());
    const section = overview.section("Policies that decide nothing");

    // Act
    section.toggle();

    // Assert
    expect(section.itemTexts).toStrictEqual(["policy 4"]);
    expect(section.buttonCount).toBe(0);
  });

  it("should name a policy that decides nothing by its name when it has one", () => {
    // Arrange
    const changes = {
      analysis: {
        ...ODD_ANALYSIS,
        policies: ODD_ANALYSIS.policies.map((policy) => ({
          ...policy,
          decided: 0,
        })),
      },
    };
    const { overview } = renderOverview(changes);
    const section = overview.section("Policies that decide nothing");

    // Act
    section.toggle();

    // Assert
    expect(section.itemTexts).toStrictEqual([
      "components use helpers",
      "policy 1",
    ]);
  });

  describe("the unknown files", () => {
    it("should open the one that is pressed", () => {
      // Arrange
      const onOpen = jest.fn();
      const { overview } = renderOverview({}, onOpen);
      const section = overview.section("Unknown files");
      section.toggle();

      // Act
      section.file("scripts/release.ts").press();

      // Assert
      expect(onOpen.mock.calls).toStrictEqual([
        [{ kind: "file", path: "scripts/release.ts" }],
      ]);
    });

    it("should be text when nothing can be opened", () => {
      // Arrange
      const { overview } = renderOverview();
      const section = overview.section("Unknown files");

      // Act
      section.toggle();

      // Assert
      expect(section.itemTexts).toStrictEqual(["scripts/release.ts"]);
      expect(section.buttonCount).toBe(0);
    });
  });
});
