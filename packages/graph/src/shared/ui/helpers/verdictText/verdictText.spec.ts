import type { DependencyVerdict } from "@boundaries/analysis";

import { getVerdictText } from "./verdictText";
import type { VerdictText } from "./verdictText.types";

describe("VerdictText", () => {
  describe("getVerdictText", () => {
    it.each<[DependencyVerdict["status"], VerdictText]>([
      ["allowed", { label: "Allowed", icon: "check", tone: "ok" }],
      ["disallowed", { label: "Disallowed", icon: "cross", tone: "bad" }],
      ["not-checked", { label: "Not checked", icon: "skip", tone: "faint" }],
      [
        "not-evaluated",
        { label: "Not evaluated", icon: "skip", tone: "faint" },
      ],
    ])("should say how %s is shown", (verdict, expected) => {
      // Act
      const text = getVerdictText(verdict);

      // Assert
      expect(text).toEqual(expected);
    });
  });
});
