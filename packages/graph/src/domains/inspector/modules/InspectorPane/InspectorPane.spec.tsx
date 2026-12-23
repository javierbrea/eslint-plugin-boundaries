import { ThemeRoot } from "@boundaries/ui-kit";

import type { GraphProps } from "@/contract";
import { renderInSession } from "@/domains/session/data/session/session.mock";
import type { SessionRender } from "@/domains/session/data/session/session.mock";
import { EMPTY_ANALYSIS, SMALL_ANALYSIS } from "@/shared/testing/analyses";

import { InspectorPane } from "./InspectorPane";
import { InspectorPanePom } from "./InspectorPane.pom";

const COMPONENT = "element-type:component";
const COMPONENT_TO_MODULE = "element-type:component|element-type:module";
const PRICE = `${COMPONENT}>element:src/components/Price`;

/** What a spec gets from the pane it renders */
type Page = SessionRender & {
  /** The page object of the pane */
  readonly pane: InspectorPanePom;
};

/**
 * Renders the pane in a session with the small project.
 * @param onOpen Called with what the user asks to open.
 * @returns The page object of the pane, and the session.
 */
function renderPane(onOpen?: GraphProps["onOpen"]): Page {
  const session = renderInSession(
    <ThemeRoot>
      <InspectorPane />
    </ThemeRoot>,
    { onOpen }
  );

  return { ...session, pane: new InspectorPanePom() };
}

describe("InspectorPane", () => {
  it("should be the overview while nothing is selected", () => {
    // Arrange
    const { pane } = renderPane();

    // Act
    const { layout, overview, node, edge } = pane;

    // Assert
    expect(layout.headLabel).toBe("Overview");
    expect(layout.clearButton.isRendered).toBe(false);
    expect(overview.isRendered).toBe(true);
    expect(node.isRendered).toBe(false);
    expect(edge.isRendered).toBe(false);
  });

  it("should tell of the node that is selected", () => {
    // Arrange
    const { actions, pane } = renderPane();

    // Act
    actions.select({ kind: "node", id: COMPONENT });

    // Assert
    expect(pane.layout.headLabel).toBe("Selection");
    expect(pane.node.titleTexts).toStrictEqual(["Element type", "component"]);
    expect(pane.overview.isRendered).toBe(false);
  });

  it("should tell of the edge that is selected", () => {
    // Arrange
    const { actions, pane } = renderPane();

    // Act
    actions.select({ kind: "edge", id: COMPONENT_TO_MODULE });

    // Assert
    expect(pane.layout.headLabel).toBe("Selection");
    expect(pane.edge.titleTexts[1]).toBe("component → module");
    expect(pane.overview.isRendered).toBe(false);
  });

  it("should go back to the overview when the graph has no longer what was selected", () => {
    // Arrange
    const { actions, pane, receive } = renderPane();
    actions.select({ kind: "node", id: COMPONENT });

    // Act
    receive({ status: "current", analysis: EMPTY_ANALYSIS });

    // Assert
    expect(pane.layout.headLabel).toBe("Overview");
    expect(pane.overview.sectionLabels).toStrictEqual([]);
  });

  describe("moving through the graph", () => {
    it("should go from the overview to an edge, to the opposite one, to a node and back", () => {
      // Arrange
      const { pane } = renderPane();
      const visited: string[] = [];
      const steps = [
        () => pane.edgeRow("component → module").press(),
        () => pane.edge.opposite.press(),
        () => pane.edge.end("component").press(),
        () => pane.node.dependsOn.list.row("helper").press(),
        () => pane.layout.clearButton.press(),
      ];

      // Act
      steps.forEach((step) => {
        step();
        visited.push(pane.layout.announcement);
      });

      // Assert
      expect(visited).toStrictEqual([
        "Selected: dependencies from component to module",
        "Selected: dependencies from module to component",
        "Selected: Element type component",
        "Selected: dependencies from component to helper",
        "Nothing is selected",
      ]);
      expect(pane.overview.isRendered).toBe(true);
    });

    it("should open the node that is selected, and close it", () => {
      // Arrange
      const { actions, pane, session } = renderPane();
      actions.select({ kind: "node", id: COMPONENT });

      // Act
      pane.node.expandButton.press();
      const { expanded } = session.current.options;
      const rows = pane.node.usedBy.list.rows.map(({ texts }) => texts[0]);
      pane.node.expandButton.press();

      // Assert
      expect(expanded).toStrictEqual([COMPONENT]);
      expect(rows).toStrictEqual([
        "helper → Price",
        "module → Button",
        "module → Price",
      ]);
      expect(pane.node.expandButton.label).toBe("Expand into 2");
    });

    it("should start the sections of each selection as they start", () => {
      // Arrange
      const { actions, pane } = renderPane();
      actions.select({ kind: "node", id: COMPONENT });
      pane.section("Depends on").toggle();
      pane.section("Inside").toggle();

      // Act
      actions.select({ kind: "node", id: "element-type:module" });

      // Assert
      expect(pane.section("Depends on").isOpen).toBe(true);
      expect(pane.section("Inside").isOpen).toBe(false);
    });

    it("should keep the sections of the selection as the user left them when the node opens", () => {
      // Arrange
      const { actions, pane } = renderPane();
      actions.select({ kind: "node", id: COMPONENT });
      pane.section("Depends on").toggle();

      // Act
      pane.node.expandButton.press();

      // Assert
      expect(pane.section("Depends on").isOpen).toBe(false);
    });
  });

  describe("opening something in the host", () => {
    it("should ask to open the exact target of each kind of row", () => {
      // Arrange
      const onOpen = jest.fn();
      const { actions, pane } = renderPane(onOpen);

      // Act
      pane.section("Unknown files").toggle();
      pane.fileRow("scripts/release.ts").press();
      actions.select({ kind: "edge", id: COMPONENT_TO_MODULE });
      pane.dependencyRow("../../modules/cart").press();
      actions.changeOptions(() => ({ expanded: [COMPONENT, PRICE] }));
      actions.select({
        kind: "node",
        id: `${PRICE}>file:src/components/Price/index.ts`,
      });
      pane.node.openFile();

      // Assert
      expect(onOpen.mock.calls).toStrictEqual([
        [{ kind: "file", path: "scripts/release.ts" }],
        [
          {
            kind: "dependency",
            ref: { path: "src/components/Button/index.ts", index: 0 },
          },
        ],
        [{ kind: "file", path: "src/components/Price/index.ts" }],
      ]);
    });

    it("should have no buttons for it when the host opens nothing", () => {
      // Arrange
      const { actions, pane } = renderPane();

      // Act
      pane.section("Unknown files").toggle();
      const isFileButton = pane.fileRow("scripts/release.ts").isButton;
      actions.select({ kind: "edge", id: COMPONENT_TO_MODULE });
      const isDependencyButton =
        pane.dependencyRow("../../modules/cart").isButton;
      actions.changeOptions(() => ({ expanded: [COMPONENT, PRICE] }));
      actions.select({
        kind: "node",
        id: `${PRICE}>file:src/components/Price/index.ts`,
      });

      // Assert
      expect(isFileButton).toBe(false);
      expect(isDependencyButton).toBe(false);
      expect(pane.node.actionLabels).toStrictEqual([]);
    });
  });

  describe("what a screen reader is told", () => {
    it("should be what is selected, when it changes", () => {
      // Arrange
      const { actions, pane } = renderPane();
      const told = [pane.layout.announcement];

      // Act
      actions.select({ kind: "node", id: COMPONENT });
      told.push(pane.layout.announcement);
      actions.select({ kind: "edge", id: COMPONENT_TO_MODULE });
      told.push(pane.layout.announcement);
      actions.select(null);
      told.push(pane.layout.announcement);

      // Assert
      expect(told).toStrictEqual([
        "Nothing is selected",
        "Selected: Element type component",
        "Selected: dependencies from component to module",
        "Nothing is selected",
      ]);
    });

    it("should not change when the figures of the same selection do", () => {
      // Arrange
      const { actions, pane } = renderPane();
      actions.select({ kind: "node", id: COMPONENT });
      const { announcement } = pane.layout;
      const { figures } = pane.node;

      // Act
      actions.changeOptions(() => ({ verdicts: ["disallowed"] }));

      // Assert
      expect(pane.node.figures).not.toStrictEqual(figures);
      expect(pane.layout.announcement).toBe(announcement);
    });
  });

  describe("the focus", () => {
    it("should go to the pane when the row that was pressed is gone", () => {
      // Arrange
      const { pane } = renderPane();

      // Act
      pane.edgeRow("component → module").press();

      // Assert
      expect(pane.edge.isRendered).toBe(true);
      expect(pane.layout.isFocused).toBe(true);
    });

    it("should go to the pane when the selection is cleared", () => {
      // Arrange
      const { actions, pane } = renderPane();
      actions.select({ kind: "node", id: COMPONENT });

      // Act
      pane.layout.clearButton.press();

      // Assert
      expect(pane.overview.isRendered).toBe(true);
      expect(pane.layout.isFocused).toBe(true);
    });

    it("should stay in the button that opens the node, which is there in both states", () => {
      // Arrange
      const { actions, pane } = renderPane();
      actions.select({ kind: "node", id: COMPONENT });

      // Act
      pane.node.expandButton.press();

      // Assert
      expect(pane.node.expandButton.label).toBe("Collapse");
      expect(pane.node.expandButton.isFocused).toBe(true);
    });

    it("should not come to the pane when something else changes the selection", () => {
      // Arrange
      const { actions, pane } = renderPane();

      // Act
      actions.select({ kind: "node", id: COMPONENT });

      // Assert
      expect(pane.layout.isFocused).toBe(false);
    });
  });

  it("should tell of a new analysis of the project", () => {
    // Arrange
    const { actions, pane, receive } = renderPane();
    actions.select({ kind: "edge", id: COMPONENT_TO_MODULE });

    // Act
    receive({
      status: "current",
      analysis: { ...SMALL_ANALYSIS, policies: [] },
    });

    // Assert
    expect(pane.dependencyRow("../../modules/cart").texts[1]).toBe(
      "custom message"
    );
  });
});
