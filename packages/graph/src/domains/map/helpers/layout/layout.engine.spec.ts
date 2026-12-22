import { startLayout } from "./layout";
import { createEdge, createNode } from "./layout.mock";
import type { LayoutBox, LayoutGraph, LayoutNode } from "./layout.types";

/** The parts of a worker that the engine gives when it runs in the thread of the page, which are all but `terminate` */
const { Worker: EngineWorker } = jest.requireActual<{
  readonly Worker: new () => object;
}>("elkjs/lib/elk-worker.min.js");

/** Three nested levels, with edges inside each one and between them */
const GRAPH: LayoutGraph = {
  nodes: [
    createNode("app"),
    createNode("modules"),
    createNode("components"),
    createNode("auth", "modules"),
    createNode("cart", "modules"),
    createNode("Button", "components"),
    createNode("Price", "components"),
    createNode("auth/form", "auth"),
    createNode("auth/link", "auth"),
    createNode("auth/data", "auth"),
  ],
  edges: [
    createEdge("app", "auth/form"),
    createEdge("app", "cart"),
    createEdge("auth/form", "auth/data"),
    createEdge("auth/link", "auth/data"),
    createEdge("auth/data", "cart"),
    createEdge("auth/form", "Button"),
    createEdge("cart", "Price"),
  ],
};

/**
 * Lays a graph out with the engine.
 * @param graph The graph.
 * @returns The box of a node by its id.
 */
async function layOut(graph: LayoutGraph): Promise<(id: string) => LayoutBox> {
  const outcome = await startLayout(graph).result;

  if (outcome.status !== "done") {
    throw new Error(`The layout did not end: ${JSON.stringify(outcome)}`);
  }
  return (id) => {
    const box = outcome.boxes.get(id);

    if (box === undefined) {
      throw new Error(`The layout has no box for ${id}`);
    }
    return box;
  };
}

/**
 * Tells whether two boxes share some area.
 * @param one A box.
 * @param other Another box.
 * @returns Whether they do.
 */
function doOverlap(one: LayoutBox, other: LayoutBox): boolean {
  return (
    one.x < other.x + other.width &&
    other.x < one.x + one.width &&
    one.y < other.y + other.height &&
    other.y < one.y + one.height
  );
}

/**
 * Pairs each node of a graph with the ones after it that have the same parent.
 * @param nodes The nodes.
 * @returns The ids of each pair.
 */
function pairSiblings(nodes: readonly LayoutNode[]): [string, string][] {
  return nodes.flatMap((node, index) =>
    nodes
      .slice(index + 1)
      .filter((other) => other.parent === node.parent)
      .map((other): [string, string] => [node.id, other.id])
  );
}

/**
 * Tells whether a box holds another one, with the room that a node leaves around what it contains: more above it, for its name.
 * @param container The box that holds.
 * @param box The other one.
 * @returns Whether it does.
 */
function doesHold(container: LayoutBox, box: LayoutBox): boolean {
  return (
    box.x >= container.x + 20 &&
    box.y >= container.y + 44 &&
    box.x + box.width <= container.x + container.width - 20 &&
    box.y + box.height <= container.y + container.height - 18
  );
}

describe("startLayout with the engine", () => {
  let installed: typeof Worker;

  beforeEach(() => {
    installed = globalThis.Worker;
    globalThis.Worker = class extends EngineWorker {
      terminate(): void {}
    } as unknown as typeof Worker;
  });

  afterEach(() => {
    globalThis.Worker = installed;
  });

  it("should place every node with its size", async () => {
    // Act
    const boxOf = await layOut(GRAPH);

    // Assert
    const leaves = ["app", "cart", "auth/data", "Button"].map(boxOf);

    expect(GRAPH.nodes.map(({ id }) => boxOf(id))).toHaveLength(10);
    expect(leaves).toMatchObject(
      Array.from({ length: 4 }, () => ({ width: 60, height: 40 }))
    );
  });

  it("should put each node inside the one that contains it, at any depth, under the room for its name", async () => {
    // Act
    const boxOf = await layOut(GRAPH);

    // Assert
    const nested = GRAPH.nodes.filter((node) => node.parent !== null);
    const outside = nested.filter(
      (node) => !doesHold(boxOf(node.parent as string), boxOf(node.id))
    );

    expect(nested).toHaveLength(7);
    expect(outside).toStrictEqual([]);
  });

  it("should overlap no two nodes with the same parent", async () => {
    // Act
    const boxOf = await layOut(GRAPH);

    // Assert
    const siblings = pairSiblings(GRAPH.nodes);

    expect(siblings).toHaveLength(8);
    expect(
      siblings.filter(([one, other]) => doOverlap(boxOf(one), boxOf(other)))
    ).toStrictEqual([]);
  });

  it("should put the start of each edge at the left of its end, in every level", async () => {
    // Act
    const boxOf = await layOut(GRAPH);

    // Assert
    const backwards = [
      ["app", "modules"],
      ["modules", "components"],
      ["auth", "cart"],
      ["auth/form", "auth/data"],
      ["auth/link", "auth/data"],
    ].filter(([from, to]) => {
      const start = boxOf(from);

      return start.x + start.width > boxOf(to).x;
    });

    expect(backwards).toStrictEqual([]);
  });

  it("should give a node with children the size of what it contains, and at least its own", async () => {
    // Arrange
    const child = createNode("child", "wide");
    const wide: LayoutNode = {
      id: "wide",
      parent: null,
      width: 300,
      height: 10,
    };

    // Act
    const boxOf = await layOut({ nodes: [wide, child], edges: [] });

    // Assert
    expect(boxOf("wide")).toMatchObject({ width: 300, height: 44 + 40 + 18 });
  });

  it("should keep the boxes inside a node when another one of the first level opens", async () => {
    // Arrange
    const nodes = GRAPH.nodes.filter((node) => node.parent !== "components");
    const { x, y } = (await layOut(GRAPH))("auth");

    // Act
    const boxOf = await layOut({
      nodes,
      edges: [
        ...GRAPH.edges.slice(0, 5),
        createEdge("auth/form", "components"),
        createEdge("cart", "components"),
      ],
    });

    // Assert
    const opened = await layOut(GRAPH);
    const inside = ["auth/form", "auth/link", "auth/data"];
    const moved = boxOf("auth");

    expect(
      inside.map((id) => [boxOf(id).x - moved.x, boxOf(id).y - moved.y])
    ).toStrictEqual(inside.map((id) => [opened(id).x - x, opened(id).y - y]));
  });

  it("should place a node whose id is the one that the engine has for the whole drawing", async () => {
    // Act
    const boxOf = await layOut({
      nodes: [createNode("root"), createNode("child", "root"), createNode("b")],
      edges: [createEdge("root", "b")],
    });

    // Assert
    expect(boxOf("child").x).toBeGreaterThan(boxOf("root").x);
    expect(boxOf("b").x).toBeGreaterThan(boxOf("root").x + boxOf("root").width);
  });

  it("should fail with the message of the engine when it refuses the graph", async () => {
    // Arrange
    const nodes: LayoutNode[] = [
      // @ts-expect-error The types allow no graph that the engine refuses, so this id is one that it cannot read
      createNode(1.5),
    ];

    // Act
    const outcome = await startLayout({ nodes, edges: [] }).result;

    // Assert
    expect(outcome).toStrictEqual({
      status: "failed",
      message: expect.stringContaining(
        "JsonImportException: Id must be a string or an integer"
      ),
    });
  });
});
