import { getEdgeState } from "./edgeState";
import type { EdgeState } from "./edgeState.types";

describe("EdgeState", () => {
  describe("getEdgeState", () => {
    it.each<
      [
        edge: string,
        verdicts: { allowed: number; disallowed: number },
        isMutual: boolean,
        expected: EdgeState,
      ]
    >([
      [
        "with one disallowed dependency among many allowed",
        { allowed: 9, disallowed: 1 },
        false,
        "disallowed",
      ],
      [
        "with one disallowed dependency, between nodes that depend on each other",
        { allowed: 9, disallowed: 1 },
        true,
        "disallowed",
      ],
      [
        "with only disallowed dependencies",
        { allowed: 0, disallowed: 2 },
        false,
        "disallowed",
      ],
      [
        "with nothing that the rule checks",
        { allowed: 0, disallowed: 0 },
        false,
        "undecided",
      ],
      [
        "with nothing that the rule checks, between nodes that depend on each other",
        { allowed: 0, disallowed: 0 },
        true,
        "mutual",
      ],
      [
        "with one allowed dependency, between nodes that depend on each other",
        { allowed: 1, disallowed: 0 },
        true,
        "mutual",
      ],
      [
        "with one allowed dependency in one direction only",
        { allowed: 1, disallowed: 0 },
        false,
        "allowed",
      ],
    ])(
      "should tell the state of an edge %s",
      (_edge, verdicts, isMutual, expected) => {
        // Act
        const state = getEdgeState(verdicts, isMutual);

        // Assert
        expect(state).toBe(expected);
      }
    );
  });
});
