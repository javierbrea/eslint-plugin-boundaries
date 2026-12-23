import type { VerdictCounts } from "@boundaries/graph-data";
import type { StateTone } from "@boundaries/ui-kit";

import {
  createDrawing,
  createEdge,
  createNode,
} from "@/domains/map/ui/helpers/mapDrawing/mapDrawing.mock";

import {
  getFlowEdges,
  getFlowNodes,
  markEdges,
  markNodes,
} from "./flowElements";

/** An open node with a closed one inside, and another one after them */
const NODES = [
  createNode("a", { expandable: true, expanded: true, childCount: 1200 }),
  createNode("c", { kind: "folder", key: "src/c", expandable: true }),
  createNode("b", { parent: "a" }),
];

const EDGES = [
  createEdge("b", "c", { allowed: 4 }),
  createEdge("c", "b", { disallowed: 1 }),
];

const DRAWING = createDrawing(NODES, EDGES);

/**
 * Does nothing with the press of a button.
 */
function ignore(): void {}

describe("FlowElements", () => {
  describe("getFlowNodes", () => {
    it("should follow the order of the tree, which is the one of the keyboard", () => {
      // Act
      const ids = getFlowNodes(DRAWING, [], ignore).map(({ id }) => id);

      // Assert
      expect(ids).toEqual(["a", "b", "c"]);
    });

    it("should give each node its box, also as the size that React Flow measures", () => {
      // Act
      const [, , node] = getFlowNodes(DRAWING, [], ignore);

      // Assert
      expect(node).toMatchObject({
        id: "c",
        position: { x: 184, y: 0 },
        width: 68,
        height: 88,
        measured: { width: 68, height: 88 },
      });
    });

    it("should draw the circles over the boxes, whose body leaves the pointer to the edges below", () => {
      // Act
      const [box, circle] = getFlowNodes(DRAWING, ["a"], ignore);

      // Assert
      expect(box.zIndex).toBeLessThan(circle.zIndex as number);
      expect(box.style).toEqual({ pointerEvents: "none" });
      expect(box.className).toBe("is-box");
      expect(circle.style).toBeUndefined();
      expect(circle.className).toBeUndefined();
    });

    it("should give each node what it draws", () => {
      // Act
      const [box, , circle] = getFlowNodes(DRAWING, ["a"], ignore);

      // Assert
      expect(box.data).toEqual({
        name: "a",
        label: "Element type a, 1 file, 0 dependencies in, 0 out, expanded",
        childCount: "1,200",
        look: "files",
        diameter: 0,
        toggle: { label: "Collapse a", isExpanded: true },
        onToggle: ignore,
      });
      expect(circle.data).toEqual({
        name: "c",
        label: "Folder src/c, 1 file, 0 dependencies in, 0 out, collapsed",
        childCount: "0",
        look: "files",
        diameter: 68,
        toggle: { label: "Expand c into 0", isExpanded: false },
        onToggle: ignore,
      });
      expect(circle.ariaLabel).toBe(circle.data.label);
    });

    it("should have a button that acts on the nodes that are open now, and not on the ones of the drawing", () => {
      // Act
      const [box, , circle] = getFlowNodes(DRAWING, ["c"], ignore);

      // Assert
      expect(box.data.toggle).toEqual({
        label: "Expand a into 1,200",
        isExpanded: false,
      });
      expect(circle.data.toggle).toEqual({
        label: "Collapse c",
        isExpanded: true,
      });
    });

    it("should have a button only when a node holds something to show", () => {
      // Arrange
      const drawing = createDrawing([
        createNode("closed", { expandable: true }),
        createNode("open", { expanded: true }),
        createNode("file"),
      ]);

      // Act
      const withButton = getFlowNodes(drawing, [], ignore)
        .filter(({ data }) => data.toggle !== null)
        .map(({ id }) => id);

      // Assert
      expect(withButton).toEqual(["closed", "open"]);
    });
  });

  describe("getFlowEdges", () => {
    it("should give each edge its ends, its curve, its label and the arrow head of its tone", () => {
      // Act
      const [allowed, disallowed] = getFlowEdges(
        DRAWING,
        (tone) => `h-${tone}`
      );

      // Assert
      expect(allowed).toMatchObject({
        id: "b>c",
        source: "b",
        target: "c",
        markerEnd: "h-ok",
        ariaLabel: "4 dependencies from b to src/c",
        data: { tone: "ok", width: 5.5 },
      });
      expect(allowed.data?.path).toMatch(/^M \S+ \S+ Q /);
      expect(disallowed).toMatchObject({
        markerEnd: "h-bad",
        data: { tone: "bad" },
      });
      expect(disallowed.data?.width).toBeLessThan(5.5);
    });

    it.each<
      [
        tone: StateTone,
        edge: string,
        verdicts: Partial<VerdictCounts>,
        isMutual: boolean,
      ]
    >([
      [
        "bad",
        "with one disallowed dependency, before anything else",
        { allowed: 9, disallowed: 1 },
        true,
      ],
      [
        "warn",
        "with something allowed whose nodes depend on each other",
        { allowed: 9 },
        true,
      ],
      [
        "ok",
        "with one allowed dependency",
        { allowed: 1, "not-checked": 9 },
        false,
      ],
      [
        "faint",
        "with nothing that the rule checks",
        { "not-checked": 1, "not-evaluated": 1 },
        false,
      ],
      [
        "warn",
        "with nothing that the rule checks, when its nodes depend on each other",
        { "not-checked": 1, "not-evaluated": 1 },
        true,
      ],
    ])(
      "should give the tone %s to an edge %s",
      (tone, _edge, verdicts, isMutual) => {
        // Arrange
        const drawing = createDrawing(NODES, [
          createEdge("b", "c", verdicts, isMutual),
        ]);

        // Act
        const [edge] = getFlowEdges(drawing, (headTone) => `h-${headTone}`);

        // Assert
        expect(edge.data?.tone).toBe(tone);
        expect(edge.markerEnd).toBe(`h-${tone}`);
      }
    );
  });

  describe("markNodes", () => {
    const nodes = getFlowNodes(DRAWING, [], ignore);

    it("should mark what the selection touches and what is selected, and keep the other objects", () => {
      // Act
      const [box, touched, untouched] = markNodes(
        nodes,
        new Set(["a", "b"]),
        "b"
      );

      // Assert
      expect(box.className).toBe("is-box is-touched");
      expect(box.selected).toBeUndefined();
      expect(touched).toMatchObject({
        selected: true,
        domAttributes: { "aria-current": true },
      });
      expect(touched.className).toContain("is-touched");
      expect(untouched).toBe(nodes[2]);
    });
  });

  describe("markEdges", () => {
    const edges = getFlowEdges(DRAWING, (tone) => tone);

    it("should draw what the selection touches over the other edges and under the nodes, and keep the other objects", () => {
      // Act
      const [touched, untouched] = markEdges(edges, new Set(["b>c"]), "b");

      // Assert
      expect(touched).toMatchObject({ className: "is-touched", zIndex: 1 });
      expect(touched.selected).toBeUndefined();
      expect(untouched).toBe(edges[1]);
    });

    it("should mark the edge that is selected", () => {
      // Act
      const [edge] = markEdges(edges, new Set(["b>c"]), "b>c");

      // Assert
      expect(edge).toMatchObject({
        selected: true,
        domAttributes: { "aria-current": true },
      });
    });
  });
});
