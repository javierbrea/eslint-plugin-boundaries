import type { DependencyVerdict } from "@boundaries/analysis";

import type { VerdictText } from "./verdictText.types";

/** How each verdict is shown */
const VERDICT_TEXTS: Readonly<
  Record<DependencyVerdict["status"], VerdictText>
> = {
  allowed: { label: "Allowed", icon: "check", tone: "ok" },
  disallowed: { label: "Disallowed", icon: "cross", tone: "bad" },
  "not-checked": { label: "Not checked", icon: "skip", tone: "faint" },
  "not-evaluated": { label: "Not evaluated", icon: "skip", tone: "faint" },
};

/**
 * Says how a verdict is shown.
 * @param verdict The verdict.
 * @returns Its label, its icon and its tone. A dependency that the rule does not check and one that no rule evaluates share the icon and the tone, because neither is a problem.
 */
export function getVerdictText(
  verdict: DependencyVerdict["status"]
): VerdictText {
  return VERDICT_TEXTS[verdict];
}
