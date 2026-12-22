import { ThemeRoot } from "@boundaries/ui-kit";
import { ICON_PATHS } from "@boundaries/ui-kit/testing";
import { render } from "@testing-library/react";
import { ReactFlow } from "@xyflow/react";
import type { ReactNode } from "react";

import { MapNode } from "./MapNode";
import { FAR_ATTRIBUTE } from "./MapNode.constants";
import { MapNodePom } from "./MapNode.pom";
import type { MapFlowNode, MapNodeData } from "./MapNode.types";

const NODE_TYPES = { map: MapNode };

const ID = "element-type:component";

/** A closed node with files */
const DATA: MapNodeData = {
  name: "component",
  label: "Element type component, 3 files",
  childCount: "2",
  look: "files",
  diameter: 40,
  toggle: { label: "Expand component into 2", isExpanded: false },
  onToggle: () => {},
};

/** The same node, open */
const BOX_DATA: MapNodeData = {
  ...DATA,
  diameter: 0,
  toggle: { label: "Collapse component", isExpanded: true },
};

/** What a spec gets from the node that it renders */
type Rendered = {
  /** The page object of the node */
  readonly node: MapNodePom;
  /** Renders the node again with other data */
  readonly rerender: (data: MapNodeData) => void;
};

/**
 * Renders a node as React Flow does, which gives it the root element and tells it whether it is selected.
 * @param data What the node draws.
 * @param options What differs around it.
 * @param options.selected Whether it is selected.
 * @param options.isFar Whether the Map is so far that a button is too small to press.
 * @returns The page object of the node, and how to render it again.
 */
function renderNode(
  data: MapNodeData,
  {
    selected = false,
    isFar = false,
  }: { readonly selected?: boolean; readonly isFar?: boolean } = {}
): Rendered {
  const draw = (current: MapNodeData): ReactNode => {
    const node: MapFlowNode = {
      id: ID,
      type: "map",
      position: { x: 0, y: 0 },
      width: 80,
      height: 60,
      selected,
      ariaLabel: "The node",
      data: current,
    };

    return (
      <div {...{ [FAR_ATTRIBUTE]: isFar ? "" : undefined }}>
        <ReactFlow nodes={[node]} edges={[]} nodeTypes={NODE_TYPES} />
      </div>
    );
  };
  const { rerender } = render(draw(data), { wrapper: ThemeRoot });

  return {
    node: new MapNodePom(),
    rerender: (current) => rerender(draw(current)),
  };
}

describe("MapNode", () => {
  describe("a circle", () => {
    it("should have its size, its name and what it is as a tooltip", () => {
      // Arrange
      const { node } = renderNode(DATA);

      // Act
      const { isBox, discSize, texts, tooltip } = node;

      // Assert
      expect(isBox).toBe(false);
      expect(discSize).toEqual(["40px", "40px"]);
      expect(texts).toEqual(["component"]);
      expect(tooltip).toBe("Element type component, 3 files");
    });

    it.each([
      ["files", "var(--jsb-accent)", ""],
      ["modules", "var(--jsb-card)", "2px dashed var(--jsb-accent)"],
      ["none", "var(--jsb-faint)", ""],
    ] as const)(
      "should paint the look of a node of %s",
      (look, background, border) => {
        // Arrange
        const { node } = renderNode({ ...DATA, look });

        // Act
        const { discStyle } = node;

        // Assert
        expect(discStyle).toMatchObject({ background, border });
      }
    );

    it("should have no ring", () => {
      // Arrange
      const { node } = renderNode(DATA);

      // Act
      const { boxShadow } = node.discStyle;

      // Assert
      expect(boxShadow).toBe("");
    });

    it("should have a ring when it is selected", () => {
      // Arrange
      const { node } = renderNode(DATA, { selected: true });

      // Act
      const { boxShadow } = node.discStyle;

      // Assert
      expect(boxShadow).toBe(
        "0 0 0 4px var(--jsb-card),0 0 0 7px var(--jsb-accent)"
      );
    });

    it("should keep the size of its name on screen with the scale of the Map", () => {
      // Arrange
      const { node } = renderNode(DATA);

      // Act
      const { nameTransform } = node;

      // Assert
      expect(nameTransform).toBe("scale(var(--label-scale, 1))");
    });
  });

  describe("a box", () => {
    it("should have no circle, and a head with its name and how many children it has", () => {
      // Arrange
      const { node } = renderNode(BOX_DATA);

      // Act
      const { isBox, look, discSize, texts } = node;

      // Assert
      expect(isBox).toBe(true);
      expect(look).toBeNull();
      expect(discSize).toBeNull();
      expect(texts).toEqual(["component", "2"]);
    });

    it("should take the pointer in its head, whatever the rest of it does", () => {
      // Arrange
      const { node } = renderNode(BOX_DATA);

      // Act
      const { head } = node.pointerEvents;

      // Assert
      expect(head).toBe("auto");
    });

    it("should have no ring", () => {
      // Arrange
      const { node } = renderNode(BOX_DATA);

      // Act
      const { boxRing } = node;

      // Assert
      expect(boxRing).toBe("");
    });

    it("should have a ring when it is selected", () => {
      // Arrange
      const { node } = renderNode(BOX_DATA, { selected: true });

      // Act
      const { boxRing } = node;

      // Assert
      expect(boxRing).toBe("0 0 0 1px var(--jsb-accent)");
    });

    it("should keep the size of its head on screen with the scale of the Map", () => {
      // Arrange
      const { node } = renderNode(BOX_DATA);

      // Act
      const { nameTransform } = node;

      // Assert
      expect(nameTransform).toBe("scale(var(--label-scale, 1))");
    });
  });

  describe("the button", () => {
    it("should open a closed node", () => {
      // Arrange
      const onToggle = jest.fn();
      const { node } = renderNode({ ...DATA, onToggle });

      // Act
      node.toggle();

      // Assert
      expect(node.toggleLabel).toBe("Expand component into 2");
      expect(node.toggleIcon.pathData).toBe(ICON_PATHS.plus);
      expect(onToggle.mock.calls).toEqual([[ID, true]]);
    });

    it("should close an open node", () => {
      // Arrange
      const onToggle = jest.fn();
      const { node } = renderNode({ ...BOX_DATA, onToggle });

      // Act
      node.toggle();

      // Assert
      expect(node.toggleLabel).toBe("Collapse component");
      expect(node.toggleIcon.pathData).toBe(ICON_PATHS.skip);
      expect(onToggle.mock.calls).toEqual([[ID, false]]);
    });

    it("should not be there when the node holds nothing to show", () => {
      // Arrange
      const { node } = renderNode({ ...DATA, toggle: null });

      // Act
      const { toggleLabel } = node;

      // Assert
      expect(toggleLabel).toBeNull();
    });

    it("should keep the focus when the node opens and when it closes", () => {
      // Arrange
      const { node, rerender } = renderNode(DATA);
      node.focusToggle();

      // Act
      rerender(BOX_DATA);
      const opened = [node.isBox, node.isToggleFocused];
      rerender(DATA);
      const closedAgain = [node.isBox, node.isToggleFocused];

      // Assert
      expect(opened).toEqual([true, true]);
      expect(closedAgain).toEqual([false, true]);
    });

    it("should have a ring with the focus of the keyboard", () => {
      // Arrange
      const { node } = renderNode(DATA);

      // Act
      const { toggleFocusOutline } = node;

      // Assert
      expect(toggleFocusOutline).toBe("2px solid var(--jsb-accent)");
    });

    it("should hide and take no press at the corner of a circle that is too far", () => {
      // Arrange
      const { node } = renderNode(DATA, { isFar: true });

      // Act
      const { toggleStyle } = node;

      // Assert
      expect(toggleStyle).toEqual({ opacity: "0", pointerEvents: "none" });
    });

    it("should show in the head of a box that is far, which has room for it", () => {
      // Arrange
      const { node } = renderNode(BOX_DATA, { isFar: true });

      // Act
      const { toggleStyle } = node;

      // Assert
      expect(toggleStyle.opacity).not.toBe("0");
    });
  });
});
