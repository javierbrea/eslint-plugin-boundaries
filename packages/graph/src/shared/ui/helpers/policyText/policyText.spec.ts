import type { DependencyVerdict } from "@boundaries/analysis";

import { getDecisionText, getPolicyText } from "./policyText";
import type { IdentifiedPolicy } from "./policyText.types";

describe("PolicyText", () => {
  describe("getPolicyText", () => {
    it.each<[string, IdentifiedPolicy | undefined, string]>([
      ["a policy with a name", { index: 2, name: "helpers" }, "helpers"],
      ["a policy with no name", { index: 2 }, "policy 2"],
      ["the first policy", { index: 0 }, "policy 0"],
      ["a policy whose name is empty", { index: 2, name: "" }, "policy 2"],
      ["the default", { index: null }, "default"],
      ["no policy", undefined, "no policy"],
    ])("should name %s", (_case, policy, expected) => {
      // Act
      const text = getPolicyText(policy);

      // Assert
      expect(text).toBe(expected);
    });
  });

  describe("getDecisionText", () => {
    it.each<
      [
        string,
        DependencyVerdict["status"],
        IdentifiedPolicy | undefined,
        string,
      ]
    >([
      [
        "the policy that disallows a dependency",
        "disallowed",
        { index: 2, name: "helpers" },
        "helpers",
      ],
      [
        "the default that disallows a dependency",
        "disallowed",
        { index: null },
        "default",
      ],
      [
        "the custom message of a disallowed dependency with no known policy",
        "disallowed",
        undefined,
        "custom message",
      ],
      [
        "the policy that allows a dependency",
        "allowed",
        { index: 0 },
        "policy 0",
      ],
      [
        "that nothing decided a dependency that is not checked",
        "not-checked",
        undefined,
        "no policy",
      ],
      [
        "that nothing decided a dependency that is not evaluated",
        "not-evaluated",
        undefined,
        "no policy",
      ],
    ])("should say %s", (_case, verdict, policy, expected) => {
      // Act
      const text = getDecisionText(verdict, policy);

      // Assert
      expect(text).toBe(expected);
    });
  });
});
