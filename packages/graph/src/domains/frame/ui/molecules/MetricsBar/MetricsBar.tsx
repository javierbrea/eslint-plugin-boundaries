import type { GraphMetrics } from "@boundaries/graph-data";
import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";

import { formatNumber } from "@/shared/helpers/formatCount";
import { getFigureColor } from "@/shared/ui/helpers/figureColor";

import { METRICS_BAR_LABEL, METRICS_BAR_TEST_ID } from "./MetricsBar.constants";
import type { Metric, MetricsBarProps } from "./MetricsBar.types";

const Bar = styled("div")(({ theme }) => ({
  flex: "none",
  padding: "8px 14px",
  borderTop: "1px solid var(--jsb-line)",
  ...theme.typography.body2,
}));

const Figures = styled("dl")({
  display: "flex",
  flexWrap: "wrap",
  gap: "4px 20px",
  margin: 0,
  fontVariantNumeric: "tabular-nums",
});

const Figure = styled("div")({ display: "flex", gap: 6 });

// The term comes first in the list, as a list of definitions needs, and is drawn after its number
const Term = styled("dt")({ order: 1, color: "var(--jsb-muted)" });

const Value = styled("dd", {
  shouldForwardProp: (prop) => prop !== "color",
})<{ color?: string }>(({ theme, color }) => ({
  margin: 0,
  color,
  fontWeight: theme.typography.fontWeightBold,
}));

/**
 * Lists the figures of the bar.
 * @param metrics The metrics of the graph.
 * @param metrics.files How many files the filters keep.
 * @param metrics.verdicts The dependencies on screen, by verdict.
 * @param metrics.mutualPairs Pairs of nodes on screen that depend on each other.
 * @param metrics.unknownFiles Files of the project that match no element and no file category.
 * @param metrics.ignoredFiles Files that the settings ignore. They have no element and no category either, but on purpose, so they are not among the unknown ones.
 * @param metrics.unusedPolicies Policies that decide no dependency of the project.
 * @returns The figures, in order.
 */
function getMetrics({
  files,
  verdicts,
  mutualPairs,
  unknownFiles,
  ignoredFiles,
  unusedPolicies,
}: GraphMetrics): Metric[] {
  return [
    { value: files, singular: "file", plural: "files" },
    { value: verdicts.allowed, singular: "allowed", tone: "ok" },
    { value: verdicts.disallowed, singular: "disallowed", tone: "bad" },
    {
      value: verdicts["not-checked"],
      singular: "not checked",
      isOptional: true,
    },
    {
      value: verdicts["not-evaluated"],
      singular: "not evaluated",
      isOptional: true,
    },
    {
      value: mutualPairs,
      singular: "pair depends on each other",
      plural: "pairs depend on each other",
      tone: "warn",
    },
    {
      value: unknownFiles.length,
      singular: "unknown file",
      plural: "unknown files",
    },
    {
      value: ignoredFiles.length,
      singular: "ignored file",
      plural: "ignored files",
      isOptional: true,
    },
    {
      value: unusedPolicies.length,
      singular: "policy decides nothing",
      plural: "policies decide nothing",
    },
  ];
}

/**
 * The figures of the graph on screen and what needs attention in its project.
 * @param props MetricsBar props.
 * @param props.metrics The metrics of the graph on screen.
 * @returns The bar.
 */
export function MetricsBar({ metrics }: Readonly<MetricsBarProps>): ReactNode {
  return (
    <Bar
      role="group"
      aria-label={METRICS_BAR_LABEL}
      data-testid={METRICS_BAR_TEST_ID}
    >
      <Figures>
        {getMetrics(metrics)
          .filter(({ value, isOptional }) => value > 0 || !isOptional)
          .map(({ value, singular, plural = singular, tone }) => (
            <Figure key={singular}>
              <Term>{value === 1 ? singular : plural}</Term>
              <Value color={getFigureColor(value, tone)}>
                {formatNumber(value)}
              </Value>
            </Figure>
          ))}
      </Figures>
    </Bar>
  );
}
