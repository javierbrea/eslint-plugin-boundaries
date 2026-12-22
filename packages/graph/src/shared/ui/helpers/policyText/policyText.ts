import type { DependencyVerdict } from "@boundaries/analysis";

import type { IdentifiedPolicy } from "./policyText.types";

/** What the `default` option of the rule is called, which decides when no policy matches */
const DEFAULT_TEXT = "default";

/** What a dependency says when no policy decided it, because the rule does not check it or does not evaluate it */
const NO_POLICY_TEXT = "no policy";

/** What a disallowed dependency says when the analysis does not know which policy decided it. One did, and its custom message failed to render, which is what the playground says too */
const CUSTOM_MESSAGE_TEXT = "custom message";

/**
 * Names a policy.
 * @param policy The policy, or `undefined` when there is none.
 * @returns Its name, or its position when it has none, such as `policy 2`, which is its index in the options of the rule; `default` for the default, and `no policy` when there is none.
 */
export function getPolicyText(policy: IdentifiedPolicy | undefined): string {
  if (policy === undefined) {
    return NO_POLICY_TEXT;
  }
  if (policy.index === null) {
    return DEFAULT_TEXT;
  }
  return policy.name ? policy.name : `policy ${policy.index}`;
}

/**
 * Names what decided a dependency.
 * @param verdict The verdict of the dependency.
 * @param policy The policy that decided it, or `undefined` when none did or the analysis does not know which one did.
 * @returns The name of the policy, as {@link getPolicyText} writes it. Without one, `custom message` for a disallowed dependency, and `no policy` for any other.
 */
export function getDecisionText(
  verdict: DependencyVerdict["status"],
  policy: IdentifiedPolicy | undefined
): string {
  return verdict === "disallowed" && policy === undefined
    ? CUSTOM_MESSAGE_TEXT
    : getPolicyText(policy);
}
