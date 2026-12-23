import type { ElkNode } from "elkjs";

import { readBoxes, toElkGraph } from "./elkGraph";
import { createEdge, createNode } from "./layout.mock";
import type { LayoutEdge, LayoutNode } from "./layout.types";

/** Two first-level nodes that nest three levels, and one that contains nothing */
const NODES: readonly LayoutNode[] = [
  createNode("app"),
  createNode("modules"),
  createNode("auth", "modules"),
  createNode("cart", "modules"),
  createNode("auth/ui", "auth"),
  createNode("auth/ui/form", "auth/ui"),
  createNode("auth/ui/link", "auth/ui"),
  createNode("auth/data", "auth"),
  createNode("components"),
  createNode("Button", "components"),
];

/**
 * Lists every node of a graph of the engine, the whole drawing included.
 * @param node The node to start from.
 * @returns The node and what it contains, at any depth.
 */
function flatten(node: ElkNode): ElkNode[] {
  return [node, ...(node.children ?? []).flatMap(flatten)];
}

/**
 * Tells where each edge of a graph ends up.
 * @param edges The edges of the graph, whose nodes are {@link NODES}.
 * @returns For each edge of the engine, the level that has it and the two nodes that it joins.
 */
function projectEdges(edges: readonly LayoutEdge[]): string[][] {
  return flatten(toElkGraph({ nodes: NODES, edges })).flatMap((level) =>
    (level.edges ?? []).map(({ sources, targets }) => [
      level.id,
      ...sources,
      ...targets,
    ])
  );
}

describe("ElkGraph", () => {
  describe("toElkGraph", () => {
    it("should put each node inside the one that contains it, at any depth and in the order of the graph", () => {
      // Act
      const root = toElkGraph({ nodes: NODES, edges: [] });

      // Assert
      const children = flatten(root)
        .filter((node) => node.children !== undefined)
        .map((node) => [node.id, node.children?.map(({ id }) => id)]);

      expect(children).toStrictEqual([
        ["root", ["app", "modules", "components"]],
        ["modules", ["auth", "cart"]],
        ["auth", ["auth/ui", "auth/data"]],
        ["auth/ui", ["auth/ui/form", "auth/ui/link"]],
        ["components", ["Button"]],
      ]);
    });

    it("should give its size to a node with no children", () => {
      // Act
      const root = toElkGraph({
        nodes: [{ id: "app", parent: null, width: 31, height: 17 }],
        edges: [],
      });

      // Assert
      expect(root.children).toStrictEqual([
        { id: "app", width: 31, height: 17 },
      ]);
    });

    it("should give its size as a minimum, and the room for its name, only to a node with children", () => {
      // Act
      const root = toElkGraph({
        nodes: [
          { id: "modules", parent: null, width: 31, height: 17 },
          createNode("auth", "modules"),
        ],
        edges: [],
      });

      // Assert
      expect(root.children?.[0]).not.toHaveProperty("width");
      expect(root.children?.[0]).not.toHaveProperty("height");
      expect(root.children?.[0].layoutOptions).toMatchObject({
        "elk.padding": "[top=44,left=20,bottom=18,right=20]",
        "elk.nodeSize.constraints": "MINIMUM_SIZE",
        "elk.nodeSize.minimum": "(31,17)",
      });
      expect(root.layoutOptions).not.toHaveProperty(["elk.padding"]);
      expect(root.layoutOptions).not.toHaveProperty(["elk.nodeSize.minimum"]);
    });

    it("should lay out every level with the same options, from left to right", () => {
      // Act
      const root = toElkGraph({ nodes: NODES, edges: [] });

      // Assert
      const levels = flatten(root).filter(({ children }) => children);
      const options = {
        "elk.algorithm": "layered",
        "elk.direction": "RIGHT",
        "elk.aspectRatio": "1.6",
        "elk.edgeRouting": "POLYLINE",
        "elk.layered.spacing.nodeNodeBetweenLayers": "52",
        "elk.spacing.nodeNode": "28",
        "elk.spacing.edgeEdge": "1",
        "elk.spacing.edgeNode": "4",
        "elk.layered.spacing.edgeEdgeBetweenLayers": "1",
        "elk.layered.spacing.edgeNodeBetweenLayers": "4",
      };

      expect(levels.map(({ layoutOptions }) => layoutOptions)).toMatchObject(
        Array.from({ length: 5 }, () => options)
      );
    });

    it.each<[string, LayoutEdge, string[]]>([
      [
        "two nodes of the first level, in the whole drawing",
        createEdge("app", "components"),
        ["root", "app", "components"],
      ],
      [
        "two nodes of the same one, in the one that contains them",
        createEdge("auth/ui/form", "auth/ui/link"),
        ["auth/ui", "auth/ui/form", "auth/ui/link"],
      ],
      [
        "nodes of two others, between those two",
        createEdge("cart", "Button"),
        ["root", "modules", "components"],
      ],
      [
        "a node inside another one and one of the first level",
        createEdge("cart", "app"),
        ["root", "modules", "app"],
      ],
      [
        "one of the first level and a node three levels deep",
        createEdge("app", "auth/ui/form"),
        ["root", "app", "modules"],
      ],
      [
        "a node three levels deep and one two levels deep, in the closest one that contains both",
        createEdge("auth/ui/form", "auth/data"),
        ["auth", "auth/ui", "auth/data"],
      ],
      [
        "a node three levels deep and one of the second level, in the closest one that contains both",
        createEdge("auth/ui/form", "cart"),
        ["modules", "auth", "cart"],
      ],
    ])("should put the edge between %s", (_case, edge, expected) => {
      // Act
      const projected = projectEdges([edge]);

      // Assert
      expect(projected).toStrictEqual([expected]);
    });

    it("should put a pair of boxes once, however many edges join what they contain", () => {
      // Act
      const projected = projectEdges([
        createEdge("cart", "Button"),
        createEdge("auth/ui/form", "Button"),
        createEdge("modules", "components"),
      ]);

      // Assert
      expect(projected).toStrictEqual([["root", "modules", "components"]]);
    });

    it("should put the two directions of a pair", () => {
      // Act
      const projected = projectEdges([
        createEdge("cart", "Button"),
        createEdge("Button", "cart"),
      ]);

      // Assert
      expect(projected).toStrictEqual([
        ["root", "modules", "components"],
        ["root", "components", "modules"],
      ]);
    });

    it("should tell two pairs apart whatever characters their ids have", () => {
      // Arrange
      const nodes = ["a", 'b","c', 'a","b', "c"].map((id) => createNode(id));

      // Act
      const { edges = [] } = toElkGraph({
        nodes,
        edges: [createEdge("a", 'b","c'), createEdge('a","b', "c")],
      });

      // Assert
      expect(new Set(edges.map(({ id }) => id)).size).toBe(2);
    });

    it.each<[string, LayoutEdge]>([
      [
        "a node and one that it contains",
        createEdge("modules", "auth/ui/form"),
      ],
      [
        "a node and the one that contains it",
        createEdge("auth/ui/form", "auth"),
      ],
      ["a node and itself", createEdge("auth/data", "auth/data")],
      ["a node that does not exist and another one", createEdge("gone", "app")],
      ["a node and one that does not exist", createEdge("app", "gone")],
      ["two nodes that do not exist", createEdge("gone", "lost")],
    ])("should leave out the edge between %s", (_case, edge) => {
      // Act
      const projected = projectEdges([edge, createEdge("app", "components")]);

      // Assert
      expect(projected).toStrictEqual([["root", "app", "components"]]);
    });

    it.each<[string, readonly LayoutNode[]]>([
      ["does not exist", [createNode("auth", "modules")]],
      [
        "comes after it",
        [createNode("auth", "modules"), createNode("modules")],
      ],
    ])("should throw when the parent of a node %s", (_case, nodes) => {
      // Act
      const convert = (): ElkNode => toElkGraph({ nodes, edges: [] });

      // Assert
      expect(convert).toThrow("The node auth does not come after its parent");
    });
  });

  describe("readBoxes", () => {
    it("should give the box of every node in the whole drawing, at any depth, and none for the drawing", () => {
      // Arrange
      const leaf = { id: "leaf", x: 1, y: 2, width: 10, height: 20 };
      const inner = { id: "inner", x: 30, y: 40, width: 50, height: 60 };
      const outer = { id: "outer", x: 100, y: 200, width: 300, height: 400 };
      const root = { id: "root", x: 0, y: 0, width: 500, height: 600 };

      // Act
      const boxes = readBoxes({
        ...root,
        children: [
          { ...outer, children: [{ ...inner, children: [leaf] }] },
          { ...leaf, id: "other" },
        ],
      });

      // Assert
      expect([...boxes]).toStrictEqual([
        ["outer", { x: 100, y: 200, width: 300, height: 400 }],
        ["inner", { x: 130, y: 240, width: 50, height: 60 }],
        ["leaf", { x: 131, y: 242, width: 10, height: 20 }],
        ["other", { x: 1, y: 2, width: 10, height: 20 }],
      ]);
    });
  });
});
