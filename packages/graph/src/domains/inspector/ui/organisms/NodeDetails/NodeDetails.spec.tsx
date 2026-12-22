import { renderInRoot } from "@boundaries/ui-kit/testing";

import {
  ODD_ANALYSIS,
  inspectNodeOf,
} from "@/domains/inspector/helpers/inspection/inspection.mock";
import type { InspectionChanges } from "@/domains/inspector/helpers/inspection/inspection.mock";

import { NodeDetails } from "./NodeDetails";
import { NodeDetailsPom } from "./NodeDetails.pom";
import type { NodeDetailsProps } from "./NodeDetails.types";

const COMPONENT = "element-type:component";
const PRICE = `${COMPONENT}>element:src/components/Price`;
const PRICE_FILE = `${PRICE}>file:src/components/Price/index.ts`;

/** The graph with the file of `PRICE_FILE` in it */
const OPEN_ELEMENT = { options: { expanded: [COMPONENT, PRICE] } };

/** What a spec gets from the details it renders */
type Page = {
  /** The page object of the details */
  readonly details: NodeDetailsPom;
  /** The spy of `onSelect` */
  readonly onSelect: jest.Mock;
  /** The spy of `onExpand` */
  readonly onExpand: jest.Mock;
};

/**
 * Renders the details of a node.
 * @param id The id of the node.
 * @param changes What is inspected, when it is not the small project.
 * @param onOpen Called with what the user asks to open.
 * @returns The page object of the details and its spies.
 */
function renderDetails(
  id: string,
  changes?: InspectionChanges,
  onOpen?: NodeDetailsProps["onOpen"]
): Page {
  const onSelect = jest.fn();
  const onExpand = jest.fn();

  renderInRoot(
    <NodeDetails
      inspection={inspectNodeOf(id, changes)}
      onSelect={onSelect}
      onExpand={onExpand}
      onOpen={onOpen}
    />
  );
  return { details: new NodeDetailsPom(), onSelect, onExpand };
}

describe("NodeDetails", () => {
  it.each<
    [string, string, InspectionChanges, string[], Record<string, string>]
  >([
    [
      "a group",
      COMPONENT,
      {},
      ["Element type", "component"],
      { Files: "3", "Used by": "3", "Depends on": "3" },
    ],
    [
      "a group with no key",
      "element-type",
      {},
      ["No element type"],
      { Files: "2", "Used by": "0", "Depends on": "1" },
    ],
    [
      "a file",
      PRICE_FILE,
      OPEN_ELEMENT,
      ["File", "src/components/Price/index.ts"],
      { Files: "1", "Used by": "3", "Depends on": "2" },
    ],
    [
      "the external modules",
      "external-modules",
      {},
      ["External modules"],
      { Modules: "2", "Used by": "2", "Depends on": "0" },
    ],
    [
      "a module",
      "external-module:react",
      { options: { externals: "by-module" } },
      ["External module", "react"],
      { Modules: "1", "Used by": "1", "Depends on": "0" },
    ],
    [
      "the modules that nothing resolves",
      "unresolved-modules",
      { analysis: ODD_ANALYSIS },
      ["Unresolved modules"],
      { Modules: "1", "Used by": "1", "Depends on": "0" },
    ],
  ])(
    "should say what %s is, its name and its figures",
    (_case, id, changes, titleTexts, figures) => {
      // Arrange
      const { details } = renderDetails(id, changes);

      // Assert
      expect(details.titleTexts).toStrictEqual(titleTexts);
      expect(details.figures).toStrictEqual(figures);
    }
  );

  describe("opening and closing the node", () => {
    it("should open a closed one", () => {
      // Arrange
      const { details, onExpand } = renderDetails(COMPONENT);

      // Act
      details.expandButton.press();

      // Assert
      expect(details.expandButton.label).toBe("Expand into 2");
      expect(onExpand.mock.calls).toStrictEqual([[COMPONENT, true]]);
    });

    it("should close an open one", () => {
      // Arrange
      const { details, onExpand } = renderDetails(COMPONENT, OPEN_ELEMENT);

      // Act
      details.expandButton.press();

      // Assert
      expect(details.expandButton.label).toBe("Collapse");
      expect(onExpand.mock.calls).toStrictEqual([[COMPONENT, false]]);
    });

    it("should have no button for one with nothing inside", () => {
      // Arrange
      const { details } = renderDetails(PRICE_FILE, OPEN_ELEMENT);

      // Act
      const { actionLabels } = details;

      // Assert
      expect(actionLabels).toStrictEqual([]);
    });
  });

  describe("opening a file", () => {
    it("should ask to open the file that the node is", () => {
      // Arrange
      const onOpen = jest.fn();
      const { details } = renderDetails(PRICE_FILE, OPEN_ELEMENT, onOpen);

      // Act
      details.openFile();

      // Assert
      expect(details.actionLabels).toStrictEqual(["Open file"]);
      expect(onOpen.mock.calls).toStrictEqual([
        [{ kind: "file", path: "src/components/Price/index.ts" }],
      ]);
    });

    it("should have no button for a node that is not a file", () => {
      // Arrange
      const { details } = renderDetails(COMPONENT, {}, jest.fn());

      // Act
      const { actionLabels } = details;

      // Assert
      expect(actionLabels).toStrictEqual(["Expand into 2"]);
    });
  });

  describe("the sections", () => {
    it("should have the edges in each direction, and the dependencies inside the node closed", () => {
      // Arrange
      const { details } = renderDetails(COMPONENT);

      // Act
      const { sectionLabels, dependsOn, usedBy, inside } = details;

      // Assert
      expect(sectionLabels).toStrictEqual([
        "Depends on (3)",
        "Used by (2)",
        "Inside (1)",
      ]);
      expect(dependsOn.list.rows.map(({ texts }) => texts)).toStrictEqual([
        ["module", "1 of 1"],
        ["helper", "1"],
        ["External modules", "1"],
      ]);
      expect(usedBy.list.rows.map(({ texts }) => texts)).toStrictEqual([
        ["helper", "1 of 1"],
        ["module", "2"],
      ]);
      expect(inside.isOpen).toBe(false);
    });

    it("should leave out the ones with nothing", () => {
      // Arrange
      const { details } = renderDetails("external-modules");

      // Act
      const { sectionLabels } = details;

      // Assert
      expect(sectionLabels).toStrictEqual(["Used by (2)"]);
    });

    it("should say both ends of the edges that cross the border of an open node", () => {
      // Arrange
      const { details } = renderDetails(COMPONENT, {
        options: { expanded: [COMPONENT] },
      });

      // Act
      const { dependsOn, usedBy } = details;

      // Assert
      expect(dependsOn.list.rows.map(({ texts }) => texts[0])).toStrictEqual([
        "Button → module",
        "Price → helper",
        "Price → External modules",
      ]);
      expect(usedBy.list.rows.map(({ texts }) => texts[0])).toStrictEqual([
        "helper → Price",
        "module → Button",
        "module → Price",
      ]);
    });

    it("should select the edge of a row, in both directions", () => {
      // Arrange
      const { details, onSelect } = renderDetails(COMPONENT);

      // Act
      details.dependsOn.list.row("module").press();
      details.usedBy.list.row("module").press();

      // Assert
      expect(onSelect.mock.calls).toStrictEqual([
        [{ kind: "edge", id: "element-type:component|element-type:module" }],
        [{ kind: "edge", id: "element-type:module|element-type:component" }],
      ]);
    });

    it("should open a dependency from inside the node", () => {
      // Arrange
      const onOpen = jest.fn();
      const { details } = renderDetails(COMPONENT, {}, onOpen);
      details.inside.toggle();

      // Act
      details.inside.list.row("index.spec.ts").press();

      // Assert
      expect(onOpen.mock.calls).toStrictEqual([
        [
          {
            kind: "dependency",
            ref: { path: "src/components/Price/index.spec.ts", index: 0 },
          },
        ],
      ]);
    });

    it("should have the dependencies inside the node as text when nothing can be opened", () => {
      // Arrange
      const { details } = renderDetails(COMPONENT);
      details.inside.toggle();

      // Act
      const { isButton } = details.inside.list.row("index.spec.ts");

      // Assert
      expect(isButton).toBe(false);
    });
  });
});
