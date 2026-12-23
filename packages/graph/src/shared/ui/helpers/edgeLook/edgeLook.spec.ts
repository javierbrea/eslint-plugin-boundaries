import { EDGE_LOOKS } from "./edgeLook.constants";

describe("EdgeLook", () => {
  describe("the looks of the states", () => {
    it.each(["label", "tone"] as const)(
      "should tell each state from the others by its %s",
      (part) => {
        // Arrange
        const looks = Object.values(EDGE_LOOKS);

        // Act
        const parts = new Set(looks.map((look) => look[part]));

        // Assert
        expect(parts.size).toBe(looks.length);
      }
    );
  });
});
