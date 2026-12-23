import type { GraphNode } from "@boundaries/graph-data";
import { ThemeRoot } from "@boundaries/ui-kit";
import { act, render, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

import type { MapDrawing } from "@/domains/map/ui/helpers/mapDrawing";
import {
  createDrawing,
  createEdge,
  createNode,
} from "@/domains/map/ui/helpers/mapDrawing/mapDrawing.mock";
import type { ToggledNode } from "@/domains/session/helpers/graphOptions";
import type { SelectedItem } from "@/domains/session/helpers/selection";
import type { AnimationsSetting } from "@/domains/session/helpers/settings";

import { MapCanvas } from "./MapCanvas";
import { MapCanvasPom } from "./MapCanvas.pom";
import type { MapCanvasProps } from "./MapCanvas.types";

/** An open node with a closed one inside, and two more after them */
const NODES = [
  createNode("a", { expandable: true, expanded: true, childCount: 1 }),
  createNode("c", { expandable: true, childCount: 2 }),
  createNode("d"),
  createNode("b", { parent: "a", expandable: true, childCount: 3 }),
];

const B_TO_C = createEdge("b", "c", { allowed: 4 });
const C_TO_D = createEdge("c", "d", { disallowed: 1 });

const DRAWING = createDrawing(NODES, [B_TO_C, C_TO_D]);

/** The labels of what the drawing has */
const A = /^Element type a,/;
const B = /^Element type b,/;
const C = /^Element type c,/;
const D = /^Element type d,/;
const EDGE_B_C = "4 dependencies from b to c";
const EDGE_C_D = "1 dependency from c to d, 1 disallowed";

const PROPS: MapCanvasProps = {
  drawing: DRAWING,
  selection: null,
  expandedIds: ["a"],
  isDimmed: false,
  isEmpty: false,
  animations: "auto",
  onSelect: () => {},
  onToggle: () => {},
};

/** How what fades little by little does it */
const FADE = "opacity 120ms ease-out";

/** What a spec gets from the canvas that it renders */
type Rendered = {
  /** The page object of the canvas */
  readonly canvas: MapCanvasPom;
  /** The calls to say what the user selected */
  readonly onSelect: jest.Mock;
  /** The calls to say what the user opened or closed */
  readonly onToggle: jest.Mock;
  /** Renders the canvas again with other props */
  readonly update: (props: Partial<MapCanvasProps>) => void;
  /** Hides or shows what contains the canvas, as a host does */
  readonly setHidden: (isHidden: boolean) => void;
};

/**
 * Selects a node of the drawing.
 * @param id Its id.
 * @returns The selection.
 */
function selectNode(id: string): SelectedItem {
  return {
    kind: "node",
    node: NODES.find((node) => node.id === id) as GraphNode,
  };
}

/**
 * Renders the canvas and lets the timer run in which React Flow starts.
 * @param props What differs from the drawing with nothing selected.
 * @param startsHidden Whether what contains the canvas starts hidden.
 * @returns The page object of the canvas, the calls and how to render it again.
 */
async function renderCanvas(
  props: Partial<MapCanvasProps> = {},
  startsHidden = false
): Promise<Rendered> {
  const onSelect = jest.fn();
  const onToggle = jest.fn();
  let changes: Partial<MapCanvasProps> = {};
  let isHidden = startsHidden;
  const draw = (): ReactNode => (
    <div hidden={isHidden}>
      <MapCanvas
        {...PROPS}
        onSelect={onSelect}
        onToggle={onToggle}
        {...props}
        {...changes}
      />
    </div>
  );
  const { rerender } = render(draw(), { wrapper: ThemeRoot });

  await act(() => jest.advanceTimersByTimeAsync(10));
  return {
    canvas: new MapCanvasPom(),
    onSelect,
    onToggle,
    update: (next) => {
      changes = next;
      rerender(draw());
    },
    setHidden: (next) => {
      isHidden = next;
      rerender(draw());
      // React Flow measures its canvas, as it does in a browser when the size changes
      act(() => {
        window.dispatchEvent(new Event("resize"));
      });
    },
  };
}

/**
 * Listens to the keys that get to the page, as a dialog of the host does.
 * @param signal Stops listening.
 * @returns The keys, in the order that they get there.
 */
function listenToPage(signal: AbortSignal): string[] {
  const keys: string[] = [];

  document.addEventListener("keydown", ({ key }) => keys.push(key), { signal });
  return keys;
}

/**
 * Says whether the user asked for less motion. Without it, a spec has a user who did and never changes it.
 * @param startsReduced Whether the user asked for it from the start.
 * @returns Changes it while the canvas is on screen, as the settings of the system do.
 */
function mockMotion(startsReduced: boolean): (isReduced: boolean) => void {
  const listeners = new Set<() => void>();
  let isReduced = startsReduced;

  jest.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        get matches() {
          return query === "(prefers-reduced-motion: reduce)" && isReduced;
        },
        media: query,
        // The theme of MUI listens with the old methods
        addListener: () => {},
        removeListener: () => {},
        addEventListener: (_type: string, listener: () => void) => {
          listeners.add(listener);
        },
        removeEventListener: (_type: string, listener: () => void) => {
          listeners.delete(listener);
        },
      }) as unknown as MediaQueryList
  );
  return (next) => {
    isReduced = next;
    act(() => listeners.forEach((listener) => listener()));
  };
}

/**
 * Builds a drawing of 24 nodes, where some depend on others.
 * @param edgeCount How many edges it has.
 * @param toggledNode The node that the user opened or closed.
 * @returns The drawing.
 */
function createLargeDrawing(
  edgeCount: number,
  toggledNode: ToggledNode | null = null
): MapDrawing {
  const ids = Array.from({ length: 24 }, (_, index) => `n${index}`);
  const edges = ids.flatMap((from) =>
    ids.filter((to) => to !== from).map((to) => createEdge(from, to))
  );

  return createDrawing(
    ids.map((id) => createNode(id)),
    edges.slice(0, edgeCount),
    toggledNode
  );
}

describe("MapCanvas", () => {
  /** Stops what a spec listens to in the page */
  let listening: AbortController;

  beforeEach(() => {
    listening = new AbortController();
    jest.useFakeTimers();
  });

  afterEach(() => {
    listening.abort();
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  describe("the drawing", () => {
    it("should draw every node in the order of the tree, and every edge", async () => {
      // Arrange
      const { canvas } = await renderCanvas();

      // Act
      const { nodeLabels, edgeLabels, isNamedMap } = canvas;

      // Assert
      expect(isNamedMap).toBe(true);
      expect(nodeLabels).toEqual([
        "Element type a, 1 file, 0 dependencies in, 0 out, expanded",
        "Element type b, 1 file, 0 dependencies in, 0 out, collapsed",
        "Element type c, 1 file, 0 dependencies in, 0 out, collapsed",
        "Element type d, 1 file, 0 dependencies in, 0 out",
      ]);
      expect(edgeLabels).toEqual([EDGE_B_C, EDGE_C_D]);
    });

    it("should draw nothing until there is a drawing, and say nothing about it", async () => {
      // Arrange
      const { canvas } = await renderCanvas({ drawing: null });

      // Act
      const { nodeLabels, emptyText, isDimmed } = canvas;

      // Assert
      expect(nodeLabels).toEqual([]);
      expect(emptyText).toBeNull();
      expect(isDimmed).toBe(false);
    });

    it("should draw each node where the layout says", async () => {
      // Arrange
      const { canvas } = await renderCanvas();

      // Act
      const { box } = canvas.node(B);

      // Assert
      expect(box).toEqual({ x: 520, y: 0, width: 68, height: 88 });
    });

    it("should end each line in the arrow head of its tone, with the color of the line", async () => {
      // Arrange
      const { canvas } = await renderCanvas();

      // Act
      const colors = [EDGE_B_C, EDGE_C_D].map((label) => [
        canvas.head(label).color,
        canvas.edge(label).line.color,
      ]);

      // Assert
      expect(colors).toEqual([
        ["var(--jsb-ok)", "var(--jsb-ok)"],
        ["var(--jsb-bad)", "var(--jsb-bad)"],
      ]);
    });

    it("should draw the edges under the names, and the boxes under the circles", async () => {
      // Arrange
      const { canvas } = await renderCanvas({ selection: selectNode("d") });

      // Act
      const layers = [
        canvas.edge(EDGE_B_C),
        canvas.edge(EDGE_C_D),
        canvas.node(A),
        canvas.node(D),
      ].map(({ layer }) => layer);

      // Assert
      expect(layers).toEqual([0, 1, 2, 3]);
    });

    it("should leave the body of a box to the edges below it", async () => {
      // Arrange
      const { canvas } = await renderCanvas();

      // Act
      const { pointerEvents } = canvas.node(A);

      // Assert
      expect(pointerEvents).toEqual({ node: "none", head: "auto" });
    });

    it("should have the opacity of its number of edges", async () => {
      // Arrange
      const { canvas } = await renderCanvas();

      // Act
      const { edgeOpacity } = canvas;

      // Assert
      expect(edgeOpacity).toBe("0.45");
    });

    it("should fade when it is out of date", async () => {
      // Arrange
      const { canvas } = await renderCanvas({ isDimmed: true });

      // Act
      const { isDimmed } = canvas;

      // Assert
      expect(isDimmed).toBe(true);
    });

    it.each<[AnimationsSetting, "allowed" | "reduced", string]>([
      ["auto", "allowed", FADE],
      ["auto", "reduced", ""],
      ["on", "allowed", FADE],
      ["on", "reduced", FADE],
      ["off", "allowed", ""],
      ["off", "reduced", ""],
    ])(
      "should fade when it is out of date, and come back, as the setting %s says with motion %s",
      async (animations, motion, transition) => {
        // Arrange
        mockMotion(motion === "reduced");
        const { canvas, update } = await renderCanvas({
          animations,
          isDimmed: true,
        });
        const { isDimmed, dimTransition } = canvas;

        // Act
        update({ animations, isDimmed: false });

        // Assert
        expect([isDimmed, canvas.isDimmed]).toEqual([true, false]);
        expect([dimTransition, canvas.dimTransition]).toEqual([
          transition,
          transition,
        ]);
      }
    );

    it("should not repeat the id of an arrow head in another Map of the page", async () => {
      // Arrange
      await renderCanvas();
      await renderCanvas();

      // Act
      const { repeatedIds } = new MapCanvasPom({ index: 1 });

      // Assert
      expect(repeatedIds).toEqual([]);
    });
  });

  describe("the pointer", () => {
    it("should select a node and an edge", async () => {
      // Arrange
      const { canvas, onSelect } = await renderCanvas();

      // Act
      canvas.node(B).select();
      canvas.edge(EDGE_C_D).select();

      // Assert
      expect(onSelect.mock.calls).toEqual([
        [{ kind: "node", id: "b" }],
        [{ kind: "edge", id: "c>d" }],
      ]);
    });

    it("should clear the selection in an empty place", async () => {
      // Arrange
      const { canvas, onSelect } = await renderCanvas({
        selection: selectNode("b"),
      });

      // Act
      canvas.pressEmptyPlace();

      // Assert
      expect(onSelect).toHaveBeenLastCalledWith(null);
    });

    it("should open and close a node with its button, without selecting it", async () => {
      // Arrange
      const { canvas, onSelect, onToggle } = await renderCanvas();

      // Act
      canvas.node(B).toggle();
      canvas.node(A).toggle();

      // Assert
      expect(onToggle.mock.calls).toEqual([
        ["b", true],
        ["a", false],
      ]);
      expect(onSelect).not.toHaveBeenCalled();
    });
  });

  describe("the keyboard", () => {
    it("should stop at every node and every edge", async () => {
      // Arrange
      const { canvas } = await renderCanvas();

      // Act
      const stops = [
        ...[A, B, C, D].map((label) => canvas.node(label).isTabStop),
        ...[EDGE_B_C, EDGE_C_D].map((label) => canvas.edge(label).isTabStop),
      ];

      // Assert
      expect(stops).toEqual([true, true, true, true, true, true]);
    });

    it.each([
      ["Enter", true],
      [" ", false],
    ])(
      "should select a node and an edge with the key '%s', without scrolling the page with it",
      async (key, isLeft) => {
        // Arrange
        const { canvas, onSelect } = await renderCanvas();

        // Act
        const isNodeKeyLeft = canvas.node(C).press(key);
        const isEdgeKeyLeft = canvas.edge(EDGE_B_C).press(key);

        // Assert
        expect(onSelect.mock.calls).toEqual([
          [{ kind: "node", id: "c" }],
          [{ kind: "edge", id: "b>c" }],
        ]);
        expect([isNodeKeyLeft, isEdgeKeyLeft]).toEqual([isLeft, isLeft]);
      }
    );

    it("should leave the keys of a button to the button, and select nothing", async () => {
      // Arrange
      const { canvas, onSelect } = await renderCanvas();

      // Act
      const areKeysLeft = ["Enter", " "].map((key) =>
        canvas.node(B).pressToggle(key)
      );

      // Assert
      expect(areKeysLeft).toEqual([true, true]);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it.each([
      ["the selected node", B],
      ["another node", C],
    ])("should clear the selection with Escape on %s", async (_case, label) => {
      // Arrange
      const { canvas, onSelect } = await renderCanvas({
        selection: selectNode("b"),
      });

      // Act
      canvas.node(label).press("Escape");

      // Assert
      expect(onSelect.mock.calls).toEqual([[null]]);
    });

    it("should clear the selection with Escape on a button and on an edge", async () => {
      // Arrange
      const { canvas, onSelect } = await renderCanvas({
        selection: selectNode("b"),
      });

      // Act
      canvas.node(B).pressToggle("Escape");
      canvas.edge(EDGE_C_D).press("Escape");

      // Assert
      expect(onSelect.mock.calls).toEqual([[null], [null]]);
    });

    it("should clear the selection with Escape on the canvas itself", async () => {
      // Arrange
      const { canvas, onSelect } = await renderCanvas({
        selection: selectNode("b"),
      });

      // Act
      canvas.press("Escape");

      // Assert
      expect(onSelect.mock.calls).toEqual([[null]]);
    });

    it("should keep from the page the Escape that clears a selection, wherever the focus is", async () => {
      // Arrange
      const { canvas, onSelect } = await renderCanvas({
        selection: selectNode("b"),
      });
      const pageKeys = listenToPage(listening.signal);

      // Act
      canvas.node(C).press("Escape");
      canvas.node(C).pressToggle("Escape");
      canvas.edge(EDGE_C_D).press("Escape");
      canvas.press("Escape");

      // Assert
      expect(onSelect.mock.calls).toEqual([[null], [null], [null], [null]]);
      expect(pageKeys).toEqual([]);
    });

    it("should leave Escape to the page with nothing selected, except in a node and in an edge, where React Flow would take it", async () => {
      // Arrange
      const { canvas } = await renderCanvas();
      const pageKeys = listenToPage(listening.signal);

      // Act
      canvas.node(C).press("Escape");
      canvas.node(C).pressToggle("Escape");
      canvas.edge(EDGE_C_D).press("Escape");
      const { length: keysOfElements } = pageKeys;
      canvas.press("Escape");

      // Assert
      expect(keysOfElements).toBe(0);
      expect(pageKeys).toEqual(["Escape"]);
    });

    it.each([
      [" ", "Space"],
      ["Control", "ControlLeft"],
      ["Shift", "ShiftLeft"],
      ["Backspace", "Backspace"],
    ])(
      "should leave the key '%s' to the page out of the Map",
      async (key, code) => {
        // Arrange
        const { canvas } = await renderCanvas();

        // Act
        const isLeft = canvas.pressInPage(key, code);

        // Assert
        expect(isLeft).toBe(true);
      }
    );

    it("should select nothing with Escape on a node that is not selected", async () => {
      // Arrange
      const { canvas, onSelect } = await renderCanvas();

      // Act
      canvas.node(B).press("Escape");

      // Assert
      expect(onSelect.mock.calls).toEqual([[null]]);
    });
  });

  describe("the selection", () => {
    it("should mark the node, and fade what it does not touch but the boxes", async () => {
      // Arrange
      const { canvas } = await renderCanvas({ selection: selectNode("d") });

      // Act
      const opacities = [A, B, C, D].map((label) => canvas.node(label).opacity);
      const edges = [EDGE_B_C, EDGE_C_D].map((label) => {
        const { opacity, isLit } = canvas.edge(label);

        return { opacity, isLit };
      });

      // Assert
      expect(canvas.node(D).isSelected).toBe(true);
      expect(canvas.node(C).isSelected).toBe(false);
      expect(opacities).toEqual(["", "0.2", "", ""]);
      expect(edges).toEqual([
        { opacity: "0.06", isLit: false },
        { opacity: "", isLit: true },
      ]);
    });

    it("should fade at once when the user asked for less motion, with no animation of each node and each edge", async () => {
      // Arrange
      const { canvas } = await renderCanvas({ selection: selectNode("d") });

      // Act
      const { transitions } = canvas;

      // Assert
      expect(transitions).toEqual(["", "", "", "", "", ""]);
    });

    it("should fade little by little when the user did not ask for less motion, and come back so when it is cleared", async () => {
      // Arrange
      mockMotion(false);
      const { canvas, update } = await renderCanvas({
        selection: selectNode("d"),
      });
      const { transitions: selected } = canvas;
      const { opacity } = canvas.node(B);

      // Act
      update({ selection: null });

      // Assert
      expect(opacity).toBe("0.2");
      expect(canvas.node(B).opacity).toBe("");
      expect(selected).toEqual([FADE, FADE, FADE, FADE, FADE, FADE]);
      expect(canvas.transitions).toEqual(selected);
    });

    it("should follow what the user asks of the system while the Map is on screen", async () => {
      // Arrange
      const setReduced = mockMotion(true);
      const { canvas } = await renderCanvas({ selection: selectNode("d") });
      const reduced = [...canvas.transitions, canvas.dimTransition];

      // Act
      setReduced(false);
      const allowed = [...canvas.transitions, canvas.dimTransition];
      setReduced(true);

      // Assert
      expect(reduced).toEqual(["", "", "", "", "", "", ""]);
      expect(allowed).toEqual([FADE, FADE, FADE, FADE, FADE, FADE, FADE]);
      expect([...canvas.transitions, canvas.dimTransition]).toEqual(reduced);
    });

    it.each<[AnimationsSetting, "allowed" | "reduced", string]>([
      ["off", "allowed", ""],
      ["off", "reduced", ""],
      ["on", "allowed", FADE],
      ["on", "reduced", FADE],
    ])(
      "should fade as the setting %s says, with motion %s",
      async (animations, motion, transition) => {
        // Arrange
        mockMotion(motion === "reduced");
        const { canvas } = await renderCanvas({
          animations,
          selection: selectNode("d"),
        });

        // Act
        const { transitions } = canvas;

        // Assert
        expect(transitions).toEqual(new Array(6).fill(transition));
      }
    );

    it("should fade at once in a drawing with more than 500 nodes and edges, unless the setting is on", async () => {
      // Arrange
      mockMotion(false);
      const { canvas, update } = await renderCanvas({
        drawing: createLargeDrawing(476),
      });
      const { transitions: most } = canvas;

      // Act
      const drawing = createLargeDrawing(477);
      update({ drawing });
      const { transitions: above, dimTransition } = canvas;
      update({ drawing, animations: "on" });

      // Assert
      expect(most).toEqual(new Array(500).fill(FADE));
      expect(above).toEqual(new Array(501).fill(""));
      // Fading the whole Map is one animation, whatever its size
      expect(dimTransition).toBe(FADE);
      expect(canvas.transitions).toEqual(new Array(501).fill(FADE));
    });

    it("should mark the edge, and fade what is not at its ends", async () => {
      // Arrange
      const { canvas } = await renderCanvas({
        selection: { kind: "edge", edge: C_TO_D },
      });

      // Act
      const opacities = [B, C, D].map((label) => canvas.node(label).opacity);

      // Assert
      expect(canvas.edge(EDGE_C_D).isSelected).toBe(true);
      expect(opacities).toEqual(["0.2", "", ""]);
    });

    it("should not fade the node that has the keyboard focus", async () => {
      // Arrange
      const { canvas, update } = await renderCanvas();
      canvas.node(B).focus();

      // Act
      update({ selection: selectNode("d") });

      // Assert
      expect(canvas.node(B).isFocused).toBe(true);
      expect(canvas.node(B).opacity).toBe("");
    });

    it("should fade nothing when the drawing does not have what is selected", async () => {
      // Arrange
      const { canvas } = await renderCanvas({
        selection: { kind: "node", node: createNode("gone") },
      });

      // Act
      const opacities = [B, C, D].map((label) => canvas.node(label).opacity);

      // Assert
      expect(opacities).toEqual(["", "", ""]);
    });

    it("should go from an edge to a node in one press, although React Flow also tells that the edge is cleared", async () => {
      // Arrange
      const { canvas, onSelect } = await renderCanvas({
        selection: { kind: "edge", edge: C_TO_D },
      });

      // Act
      canvas.node(C).select();

      // Assert
      expect(onSelect.mock.calls).toEqual([[{ kind: "node", id: "c" }]]);
    });

    it("should go from a node to an edge in one press, although React Flow also tells that the node is cleared", async () => {
      // Arrange
      const { canvas, onSelect } = await renderCanvas({
        selection: selectNode("b"),
      });

      // Act
      canvas.edge(EDGE_C_D).select();

      // Assert
      expect(onSelect.mock.calls).toEqual([[{ kind: "edge", id: "c>d" }]]);
    });
  });

  describe("the view", () => {
    it("should start with the whole Map", async () => {
      // Arrange
      const { canvas } = await renderCanvas();

      // Act
      const { x, y, zoom } = canvas.view;

      // Assert
      expect(x).toBeCloseTo(294, -1);
      // Lower than the center of the nodes, because the area has room for the names
      expect(y).toBeCloseTo(54, -1);
      // 960 wide with the margin, in a canvas of 1000 with some padding
      expect(zoom).toBeCloseTo(1, 1);
    });

    it("should show a node that was opened", async () => {
      // Arrange
      const { canvas, update } = await renderCanvas();

      // Act
      update({
        drawing: createDrawing(NODES, [], { id: "a", isExpanded: true }),
      });

      // Assert
      const { x, y, zoom } = canvas.view;

      expect(x).toBeCloseTo(42, -1);
      expect(y).toBeCloseTo(22, -1);
      // 760 wide in a canvas of 1000
      expect(zoom).toBeCloseTo(1000 / 760);
    });

    it("should center on a node that was closed, with the zoom that there is", async () => {
      // Arrange
      const { canvas, update } = await renderCanvas();
      const { zoom } = canvas.view;

      // Act
      update({
        drawing: createDrawing(NODES, [], { id: "d", isExpanded: false }),
      });

      // Assert
      expect(canvas.view.x).toBeCloseTo(386);
      expect(canvas.view.y).toBeCloseTo(44);
      expect(canvas.view.zoom).toBeCloseTo(zoom);
    });

    it("should not move with a selection, nor with another graph over the same boxes", async () => {
      // Arrange
      const { canvas, update } = await renderCanvas();
      canvas.zoom("Zoom in");
      const { view } = canvas;

      // Act
      update({
        selection: selectNode("d"),
        drawing: {
          graph: { nodes: NODES, edges: [C_TO_D] },
          placement: DRAWING.placement,
        },
      });

      // Assert
      expect(canvas.edgeLabels).toEqual([EDGE_C_D]);
      expect(canvas.view).toEqual(view);
    });

    it("should be the same in a Map that starts hidden and in one that is always shown", async () => {
      // Arrange
      const { canvas, setHidden } = await renderCanvas({}, true);

      // Act
      setHidden(false);
      await renderCanvas();

      // Assert
      expect(canvas.view).toEqual(new MapCanvasPom({ index: 1 }).view);
      expect(canvas.view.x).toBeCloseTo(294, -1);
    });

    it("should be the same after a drawing that came while the Map was hidden and after one that came while it was shown", async () => {
      // Arrange
      const drawing = createDrawing(NODES, [], { id: "a", isExpanded: true });
      const { canvas, update, setHidden } = await renderCanvas();
      const { zoom } = canvas.view;
      const { update: updateShown } = await renderCanvas();
      setHidden(true);

      // Act
      update({ drawing });
      setHidden(false);
      updateShown({ drawing });

      // Assert
      expect(canvas.view).toEqual(new MapCanvasPom({ index: 1 }).view);
      expect(canvas.view.zoom).toBeGreaterThan(zoom);
    });

    it("should stay where the user left it when the Map is hidden and shown with nothing new", async () => {
      // Arrange
      const { canvas, setHidden } = await renderCanvas();
      canvas.zoom("Zoom in");
      const { view } = canvas;

      // Act
      setHidden(true);
      setHidden(false);

      // Assert
      expect(canvas.view).toEqual(view);
    });

    it("should keep its scales while React Flow has no zoom, as in a canvas that it has not measured again", async () => {
      // Arrange
      mockMotion(false);
      const onError = jest.spyOn(console, "error");
      const { canvas, update } = await renderCanvas();
      // The clock of the animation is not the one of the fake timers. jsdom gives the canvas a rectangle of 0 by 0, which leaves the animation with no zoom
      jest.useRealTimers();

      // Act
      update({
        drawing: createDrawing(NODES, [B_TO_C], { id: "d", isExpanded: false }),
      });
      await waitFor(() => expect(canvas.view.x).toBeCloseTo(386));

      // Assert
      // React says in the console that an arrow head has a size that is not a number
      expect(onError).not.toHaveBeenCalled();
      expect(canvas.labelScale).toBe("1");
    });

    it("should go little by little, unless the user asked for less motion", async () => {
      // Arrange
      mockMotion(false);
      jest
        .spyOn(Element.prototype, "getBoundingClientRect")
        .mockReturnValue(new DOMRect(0, 0, 1000, 600));
      const { canvas, update } = await renderCanvas();
      const { x: start } = canvas.view;
      // The clock of the animation is not the one of the fake timers
      jest.useRealTimers();

      // Act
      update({
        drawing: createDrawing(NODES, [], { id: "d", isExpanded: false }),
      });

      const { x: next } = canvas.view;
      await waitFor(() => expect(canvas.view.x).toBeGreaterThan(start));
      const { x: between } = canvas.view;
      await waitFor(() => expect(canvas.view.x).toBeCloseTo(386));

      // Assert
      expect(next).toBe(start);
      expect(between).toBeLessThan(386);
    });

    it.each<
      [
        setting: AnimationsSetting,
        motion: "allowed" | "reduced",
        size: number,
        isAnimated: boolean,
      ]
    >([
      ["on", "reduced", 500, true],
      ["on", "allowed", 501, true],
      ["off", "allowed", 500, false],
      ["auto", "allowed", 500, true],
      ["auto", "allowed", 501, true],
      ["auto", "reduced", 500, false],
    ])(
      "should go to another place as the setting %s says, with motion %s and %d nodes and edges: little by little is %s",
      async (animations, motion, size, isAnimated) => {
        // Arrange
        mockMotion(motion === "reduced");
        jest
          .spyOn(Element.prototype, "getBoundingClientRect")
          .mockReturnValue(new DOMRect(0, 0, 1000, 600));
        const edgeCount = size - 24;
        const { canvas, update } = await renderCanvas({
          animations,
          drawing: createLargeDrawing(edgeCount),
        });
        const { view: start } = canvas;

        // Act
        update({
          drawing: createLargeDrawing(edgeCount, {
            id: "n0",
            isExpanded: false,
          }),
        });
        const { view: next } = canvas;

        // Assert
        // Little by little, the view is still where it was: the clock of the animation has not run yet
        expect(next.x === start.x).toBe(isAnimated);
        expect(next.zoom).toBeCloseTo(start.zoom);
      }
    );

    it("should have buttons that change the zoom, and none that locks the Map", async () => {
      // Arrange
      const { canvas } = await renderCanvas();
      const { zoom } = canvas.view;

      // Act
      canvas.zoom("Zoom in");

      // Assert
      expect(canvas.zoomLabels).toEqual([
        "Zoom in",
        "Zoom out",
        "Show the whole Map",
      ]);
      expect(canvas.view.zoom).toBeGreaterThan(zoom);
    });

    it("should show the whole Map with its button", async () => {
      // Arrange
      const { canvas } = await renderCanvas();
      canvas.zoom("Zoom in");
      const { zoom } = canvas.view;

      // Act
      canvas.zoom("Show the whole Map");

      // Assert
      await waitFor(() => expect(canvas.view.zoom).toBeGreaterThan(zoom));

      expect(canvas.view.x).toBeCloseTo(294, -1);
    });

    it("should make the names, the arrow heads and the ring of the focus grow while it is far", async () => {
      // Arrange
      const { canvas } = await renderCanvas();
      const near = [canvas.labelScale, canvas.head(EDGE_B_C).size];

      // Act
      for (let press = 0; press < 12; press += 1) {
        canvas.zoom("Zoom out");
      }

      // Assert
      expect(near).toEqual(["1", 13]);
      expect([canvas.labelScale, canvas.ringScale]).toEqual(["1.7", "8"]);
      expect(canvas.head(EDGE_B_C).size).toBeCloseTo(22.1);
      expect(canvas.node(C).toggleStyle.opacity).toBe("0");
    });
  });

  describe("what the keyboard reaches", () => {
    /**
     * Places in the page the canvas, and what is in it out of sight or not.
     * @param x Where the edges and the buttons are, from the left of the canvas, which is 1000 wide.
     * @param y Where they are from its top, which is 600 high.
     */
    function placeInPage(x: number, y: number): void {
      jest
        .spyOn(Element.prototype, "getBoundingClientRect")
        .mockImplementation(function place(this: Element) {
          return ["g", "BUTTON"].includes(this.tagName)
            ? new DOMRect(x, y, 20, 10)
            : new DOMRect(0, 0, 1000, 600);
        });
    }

    it.each([
      ["right", 2000, 300],
      ["left", -900, 300],
      ["top", 500, -400],
      ["bottom", 500, 900],
    ])(
      "should bring into sight an edge that is out at the %s",
      async (_side, x, y) => {
        // Arrange
        const { canvas } = await renderCanvas();
        const { view } = canvas;
        placeInPage(x, y);

        // Act
        canvas.edge(EDGE_B_C).focus();

        // Assert
        expect(canvas.view.x).toBeCloseTo(view.x + (x + 10 - 500) / view.zoom);
        expect(canvas.view.y).toBeCloseTo(view.y + (y + 5 - 300) / view.zoom);
        expect(canvas.view.zoom).toBe(view.zoom);
      }
    );

    it("should show that a node or an edge has the focus", async () => {
      // Arrange
      const { canvas, update } = await renderCanvas();
      const before = [canvas.node(B).ringWidth, canvas.edge(EDGE_B_C).halo];

      // Act
      canvas.node(B).focus();
      update({ isDimmed: true });
      const { ringWidth } = canvas.node(B);
      canvas.edge(EDGE_B_C).focus();
      update({ isDimmed: false });
      const { halo } = canvas.edge(EDGE_B_C);

      // Assert
      expect(before).toEqual(["", ""]);
      expect(ringWidth).toBe("calc(2px * var(--ring-scale))");
      expect(halo).toBe("var(--jsb-accent)");
    });

    it("should bring into sight the button of a node", async () => {
      // Arrange
      const { canvas } = await renderCanvas();
      const { view } = canvas;
      placeInPage(2000, 300);

      // Act
      canvas.node(B).focusToggle();

      // Assert
      expect(canvas.view.x).toBeGreaterThan(view.x);
    });

    it("should not move the view when it is in sight already", async () => {
      // Arrange
      const { canvas } = await renderCanvas();
      const { view } = canvas;
      placeInPage(10, 10);

      // Act
      canvas.edge(EDGE_B_C).focus();
      canvas.node(C).focusToggle();

      // Assert
      expect(canvas.view).toEqual(view);
    });
  });

  describe("the keyboard focus, when what has it leaves the page", () => {
    /** The drawing without the node `c` and its edges, and with the others in the same place */
    const WITHOUT_C: MapDrawing = {
      graph: { nodes: NODES.filter(({ id }) => id !== "c"), edges: [] },
      placement: DRAWING.placement,
    };

    it.each<[string, (canvas: MapCanvasPom) => void]>([
      ["a node", (canvas) => canvas.node(C).focus()],
      ["the button of a node", (canvas) => canvas.node(C).focusToggle()],
      ["an edge", (canvas) => canvas.edge(EDGE_C_D).focus()],
    ])(
      "should go to the canvas when it is %s, without moving the view",
      async (_case, giveFocus) => {
        // Arrange
        const { canvas, update } = await renderCanvas();
        canvas.zoom("Zoom in");
        giveFocus(canvas);
        const { view } = canvas;

        // Act
        update({ drawing: WITHOUT_C });

        // Assert
        expect(canvas.node(C).isRendered).toBe(false);
        expect(canvas.edgeLabels).toEqual([]);
        expect(canvas.isFocused).toBe(true);
        expect(canvas.view).toEqual(view);
      }
    );

    it("should go to the canvas when it is the button of a node that does not open any more", async () => {
      // Arrange
      const { canvas, update } = await renderCanvas({
        drawing: createDrawing([createNode("c", { expandable: true })]),
      });
      canvas.node(C).focusToggle();

      // Act
      update({ drawing: createDrawing([createNode("c")]) });

      // Assert
      expect(canvas.node(C).toggleLabel).toBeNull();
      expect(canvas.isFocused).toBe(true);
    });

    it("should go to the canvas when it is the button of an empty Map", async () => {
      // Arrange
      const { canvas, update } = await renderCanvas({
        drawing: createDrawing([]),
        isEmpty: true,
        onClearFilters: jest.fn(),
      });
      canvas.clearFilters();
      const { isFocused } = canvas;

      // Act
      update({ drawing: DRAWING, isEmpty: false });

      // Assert
      expect(isFocused).toBe(false);
      expect(canvas.canClearFilters).toBe(false);
      expect(canvas.isFocused).toBe(true);
    });

    it("should stay in another node of the Map", async () => {
      // Arrange
      const { canvas, update } = await renderCanvas();
      canvas.node(C).focus();
      canvas.node(D).focus();

      // Act
      update({ drawing: WITHOUT_C });

      // Assert
      expect(canvas.node(C).isRendered).toBe(false);
      expect(canvas.node(D).isFocused).toBe(true);
    });

    it("should stay out of the Map when the user had taken it there", async () => {
      // Arrange
      const { canvas, update } = await renderCanvas();
      await renderCanvas();
      const other = new MapCanvasPom({ index: 1 });
      canvas.node(C).focus();
      other.node(D).focus();

      // Act
      update({ drawing: WITHOUT_C });

      // Assert
      expect(canvas.node(C).isRendered).toBe(false);
      expect(other.node(D).isFocused).toBe(true);
    });
  });

  describe("nothing to draw", () => {
    it("should say that the filters leave nothing, with a button that removes them", async () => {
      // Arrange
      const onClearFilters = jest.fn();
      const { canvas } = await renderCanvas({
        drawing: createDrawing([]),
        isEmpty: true,
        onClearFilters,
      });

      // Act
      const { emptyText, emptyActions } = canvas;
      canvas.clearFilters();

      // Assert
      expect(emptyText).toBe("No file and no dependency matches the filters.");
      expect(emptyActions).toEqual(["Clear filters"]);
      expect(onClearFilters).toHaveBeenCalledTimes(1);
    });

    it("should say that the project has nothing when no filter is set", async () => {
      // Arrange
      const { canvas } = await renderCanvas({
        drawing: createDrawing([]),
        isEmpty: true,
      });

      // Act
      const { emptyText, canClearFilters } = canvas;

      // Assert
      expect(emptyText).toBe("The project has no files and no dependencies.");
      expect(canClearFilters).toBe(false);
    });
  });

  describe("assistive technology", () => {
    it("should hear only what the Map lets do", async () => {
      // Arrange
      const { canvas } = await renderCanvas();

      // Act
      const { descriptions } = canvas;

      // Assert
      expect(descriptions).toEqual([
        "Press Enter or Space to select the node, and Escape to clear the selection.",
        "Press Enter or Space to select the edge, and Escape to clear the selection.",
      ]);
    });
  });
});
