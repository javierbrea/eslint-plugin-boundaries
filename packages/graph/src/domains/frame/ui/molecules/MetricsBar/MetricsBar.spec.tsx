import { aggregateProject } from "@boundaries/graph-data";
import type { GraphMetrics } from "@boundaries/graph-data";
import { STATE_TEXT } from "@boundaries/ui-kit";
import { renderInRoot } from "@boundaries/ui-kit/testing";

import { EMPTY_ANALYSIS, SMALL_ANALYSIS } from "@/shared/testing/analyses";

import { MetricsBar } from "./MetricsBar";
import { MetricsBarPom } from "./MetricsBar.pom";

const SMALL_METRICS = aggregateProject(SMALL_ANALYSIS).metrics;
const EMPTY_METRICS = aggregateProject(EMPTY_ANALYSIS).metrics;

/** The color of the text of the component, which a number with no tone has */
const INK = "var(--jsb-ink)";

/**
 * Renders the bar.
 * @param metrics The metrics.
 * @returns The page object of the bar.
 */
function renderBar(metrics: GraphMetrics): MetricsBarPom {
  renderInRoot(<MetricsBar metrics={metrics} />);
  return new MetricsBarPom();
}

describe("MetricsBar", () => {
  describe("the figures", () => {
    it("should show each metric of a project, in a named group", () => {
      // Arrange
      const bar = renderBar(SMALL_METRICS);

      // Act
      const { figures, isNamedGroup } = bar;

      // Assert
      expect(isNamedGroup).toBe(true);
      expect(figures).toEqual([
        "10 files",
        "7 allowed",
        "2 disallowed",
        "4 not checked",
        "2 pairs depend on each other",
        "1 unknown file",
        "1 ignored file",
        "1 policy decides nothing",
      ]);
    });

    it("should leave out only what is not checked, what is not evaluated and the ignored files when there are none", () => {
      // Arrange
      const bar = renderBar(EMPTY_METRICS);

      // Act
      const { figures } = bar;

      // Assert
      expect(figures).toEqual([
        "0 files",
        "0 allowed",
        "0 disallowed",
        "0 pairs depend on each other",
        "0 unknown files",
        "0 policies decide nothing",
      ]);
    });

    it("should tell one from many, and separate the thousands", () => {
      // Arrange
      const bar = renderBar({
        files: 1,
        verdicts: {
          allowed: 2740,
          disallowed: 1,
          "not-checked": 0,
          "not-evaluated": 0,
        },
        mutualPairs: 1,
        unknownFiles: ["a.ts", "b.ts"],
        ignoredFiles: ["c.ts", "d.ts"],
        unusedPolicies: [],
      });

      // Act
      const { figures } = bar;

      // Assert
      expect(figures).toEqual([
        "1 file",
        "2,740 allowed",
        "1 disallowed",
        "1 pair depends on each other",
        "2 unknown files",
        "2 ignored files",
        "0 policies decide nothing",
      ]);
    });
  });

  describe("the dependencies that no rule evaluated", () => {
    const NOT_EVALUATED = {
      ...SMALL_METRICS,
      verdicts: { ...SMALL_METRICS.verdicts, "not-evaluated": 3 },
    };

    it("should show how many there are, after what is not checked", () => {
      // Arrange
      const bar = renderBar(NOT_EVALUATED);

      // Act
      const { figures } = bar;

      // Assert
      expect(figures.slice(3, 5)).toEqual(["4 not checked", "3 not evaluated"]);
    });

    it("should give them no tone, because they are no verdict", () => {
      // Arrange
      const bar = renderBar(NOT_EVALUATED);

      // Act
      const color = bar.colorOf("not evaluated");

      // Assert
      expect(color).toBe(INK);
    });
  });

  describe("the tones", () => {
    it("should draw in its tone a figure that is not zero", () => {
      // Arrange
      const bar = renderBar(SMALL_METRICS);

      // Act
      const colors = [
        "allowed",
        "disallowed",
        "pairs depend on each other",
      ].map((term) => bar.colorOf(term));

      // Assert
      expect(colors).toEqual([STATE_TEXT.ok, STATE_TEXT.bad, STATE_TEXT.warn]);
    });

    it.each(["allowed", "disallowed", "pairs depend on each other"])(
      "should draw no tone in %s when it is zero",
      (term) => {
        // Arrange
        const bar = renderBar(EMPTY_METRICS);

        // Act
        const color = bar.colorOf(term);

        // Assert
        expect(color).toBe(INK);
      }
    );

    it.each([
      "files",
      "not checked",
      "unknown file",
      "ignored file",
      "policy decides nothing",
    ])("should give no tone to %s, which are no verdict", (term) => {
      // Arrange
      const bar = renderBar(SMALL_METRICS);

      // Act
      const color = bar.colorOf(term);

      // Assert
      expect(color).toBe(INK);
    });
  });
});
