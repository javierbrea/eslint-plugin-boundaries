import { aggregateProject } from "@boundaries/graph-data";

import {
  EMPTY_ANALYSIS,
  OTHER_POLICIES_ANALYSIS,
  SMALL_ANALYSIS,
  evaluateSmallProject,
} from "./analyses";

/** What the metrics say of the small project */
const SMALL_CONTENT = {
  verdicts: {
    allowed: 7,
    disallowed: 2,
    "not-checked": 4,
    "not-evaluated": 0,
  },
  mutualPairs: 2,
  unknownFiles: ["scripts/release.ts"],
  ignoredFiles: ["src/generated/api.ts"],
};

// A config that the plugin does not accept evaluates nothing and throws nothing, so the specs that use these projects would pass or fail for another reason
describe("Analyses", () => {
  it.each([
    ["the small project", SMALL_ANALYSIS],
    ["the project with other policies", OTHER_POLICIES_ANALYSIS],
  ])(
    "should evaluate %s with a config that has no problem",
    (_name, analysis) => {
      // Act
      const { diagnostics, rulesValid, notEvaluated } = analysis;

      // Assert
      expect(diagnostics).toEqual([]);
      expect(rulesValid).toBe(true);
      expect(notEvaluated).toBeUndefined();
    }
  );

  it("should have in the small project everything that the graph tells apart", () => {
    // Act
    const { metrics, capturedKeys, nodes } = aggregateProject(SMALL_ANALYSIS);

    // Assert
    expect(metrics).toMatchObject(SMALL_CONTENT);
    expect(metrics.unusedPolicies).toEqual([
      expect.objectContaining({ index: 4 }),
    ]);
    expect(capturedKeys).toEqual(["component", "domain"]);
    expect(nodes.map(({ id }) => id)).toContain("external-modules");
  });

  it("should put the policies of the small project one position later in the other one", () => {
    // Act
    const [inserted, ...moved] = OTHER_POLICIES_ANALYSIS.policies;

    // Assert
    expect(inserted).toMatchObject({ index: 0, from: [], to: ["test"] });
    expect(moved.map(({ index }) => index)).toEqual([1, 2, 3, 4, 5, null]);
    expect(moved.map(({ action, from, to }) => [action, from, to])).toEqual(
      SMALL_ANALYSIS.policies.map(({ action, from, to }) => [action, from, to])
    );
  });

  it("should have nothing in the empty project", () => {
    // Act
    const { files, dependencies, policies } = EMPTY_ANALYSIS;

    // Assert
    expect(files.size).toBe(0);
    expect(dependencies).toEqual([]);
    expect(policies).toEqual([]);
  });

  it("should evaluate a new analysis each time", () => {
    // Act
    const analysis = evaluateSmallProject();

    // Assert
    expect(analysis).toEqual(SMALL_ANALYSIS);
    expect(analysis).not.toBe(SMALL_ANALYSIS);
  });
});
