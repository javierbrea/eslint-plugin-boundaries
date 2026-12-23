import type { AnimationsSetting } from "@/domains/session/helpers/settings";

import { createEdge, createNode } from "./mapDrawing.mock";
import type { MapGraph } from "./mapDrawing.types";
import { getMapMotion } from "./mapMotion";

/**
 * Builds a graph of a size.
 * @param nodeCount How many nodes it has.
 * @param edgeCount How many edges it has.
 * @returns The graph.
 */
function createGraph(nodeCount: number, edgeCount: number): MapGraph {
  return {
    nodes: Array.from({ length: nodeCount }, (_, index) =>
      createNode(`n${index}`)
    ),
    edges: Array.from({ length: edgeCount }, (_, index) =>
      createEdge(`n${index}`, "n0")
    ),
  };
}

describe("MapMotion", () => {
  describe("getMapMotion", () => {
    it.each<
      [
        setting: AnimationsSetting,
        motion: "allowed" | "reduced",
        nodeCount: number,
        edgeCount: number,
        isFadeAnimated: boolean,
        isMoveAnimated: boolean,
      ]
    >([
      ["auto", "allowed", 100, 400, true, true],
      // Neither the nodes nor the edges are more than 500, and only their sum is
      ["auto", "allowed", 100, 401, false, true],
      ["auto", "allowed", 501, 0, false, true],
      ["auto", "allowed", 0, 501, false, true],
      ["auto", "reduced", 100, 400, false, false],
      ["auto", "reduced", 100, 401, false, false],
      ["on", "allowed", 100, 400, true, true],
      ["on", "allowed", 100, 401, true, true],
      ["on", "reduced", 100, 400, true, true],
      ["on", "reduced", 100, 401, true, true],
      ["off", "allowed", 100, 400, false, false],
      ["off", "allowed", 100, 401, false, false],
      ["off", "reduced", 100, 400, false, false],
      ["off", "reduced", 100, 401, false, false],
    ])(
      "should say with %s, motion %s, %d nodes and %d edges that the fade is animated: %s, and the movement: %s",
      (
        setting,
        motion,
        nodeCount,
        edgeCount,
        isFadeAnimated,
        isMoveAnimated
      ) => {
        // Arrange
        const graph = createGraph(nodeCount, edgeCount);

        // Act
        const mapMotion = getMapMotion(graph, setting, motion === "reduced");

        // Assert
        expect(mapMotion).toEqual({ isFadeAnimated, isMoveAnimated });
      }
    );
  });
});
