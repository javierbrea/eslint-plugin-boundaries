import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";

import { formatNumber } from "@/shared/helpers/formatCount";
import { getFigureColor } from "@/shared/ui/helpers/figureColor";

import type { FigureListProps } from "./FigureList.types";

const Figures = styled("dl")({
  display: "grid",
  gridAutoFlow: "column",
  gridAutoColumns: "minmax(0, 1fr)",
  gap: 8,
  margin: 0,
});

const Tile = styled("div")({
  padding: "8px 10px",
  border: "1px solid var(--jsb-line)",
  borderRadius: "var(--jsb-radius)",
});

const Term = styled("dt")(({ theme }) => ({
  color: "var(--jsb-muted)",
  ...theme.typography.caption,
}));

const Value = styled("dd", {
  shouldForwardProp: (prop) => prop !== "color",
})<{ color?: string }>(({ theme, color }) => ({
  margin: 0,
  color,
  ...theme.typography.figure,
}));

/**
 * The figures of what is selected, one tile next to the other.
 * @param props FigureList props.
 * @param props.figures The figures.
 * @returns The tiles.
 */
export function FigureList({ figures }: Readonly<FigureListProps>): ReactNode {
  return (
    <Figures>
      {figures.map(({ label, value, tone }) => (
        <Tile key={label}>
          <Term>{label}</Term>
          <Value color={getFigureColor(value, tone)}>
            {formatNumber(value)}
          </Value>
        </Tile>
      ))}
    </Figures>
  );
}
