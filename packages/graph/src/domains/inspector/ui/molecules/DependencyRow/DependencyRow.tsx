import { Icon, STATE_TEXT, TONE_COLORS } from "@boundaries/ui-kit";
import type { StateTone } from "@boundaries/ui-kit";
import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";

import { InspectorRow } from "@/domains/inspector/ui/atoms/InspectorRow";
import { getDecisionText } from "@/shared/ui/helpers/policyText";
import { getVerdictText } from "@/shared/ui/helpers/verdictText";

import { DEPENDENCY_ROW_TEST_ID } from "./DependencyRow.constants";
import type { DependencyRowProps } from "./DependencyRow.types";

/** What the parts of the row with the color of its verdict take */
type ToneProps = { tone: StateTone };

const TONE_OPTIONS = {
  shouldForwardProp: (prop: PropertyKey) => prop !== "tone",
};

const Verdict = styled(
  "span",
  TONE_OPTIONS
)<ToneProps>(({ tone }) => ({
  display: "inline-grid",
  color: TONE_COLORS[tone],
}));

const Policy = styled(
  "span",
  TONE_OPTIONS
)<ToneProps>(({ tone }) => ({
  color: STATE_TEXT[tone],
}));

/**
 * A dependency in a list of the inspector: its verdict, the file that has it, the policy that decided it and what it imports.
 * @param props DependencyRow props.
 * @param props.dependency The dependency.
 * @param props.dependency.result The dependency in the analysis, with its verdict.
 * @param props.dependency.policy The policy that decided it.
 * @param props.onOpen Called when the user asks to open it.
 * @param props.testId The test id of the root element, in place of the default one.
 * @returns The row.
 */
export function DependencyRow({
  dependency: { result, policy },
  onOpen,
  testId = DEPENDENCY_ROW_TEST_ID,
}: Readonly<DependencyRowProps>): ReactNode {
  const { dependency, verdict } = result;
  const { label, icon, tone } = getVerdictText(verdict.status);
  const decision = getDecisionText(verdict.status, policy);

  return (
    <InspectorRow
      marker={
        <Verdict tone={tone}>
          <Icon name={icon} label={label} />
        </Verdict>
      }
      text={dependency.from}
      isPath
      detail={<Policy tone={tone}>{decision}</Policy>}
      fullDetail={decision}
      secondLine={`→ ${dependency.source}`}
      hint={verdict.status === "disallowed" ? verdict.message : undefined}
      onPress={onOpen}
      testId={testId}
    />
  );
}
