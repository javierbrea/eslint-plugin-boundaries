import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";

import { EdgeLine } from "@/domains/inspector/ui/atoms/EdgeLine";
import { RowList } from "@/domains/inspector/ui/atoms/RowList";
import { EDGE_LOOKS } from "@/shared/ui/helpers/edgeLook";

import { LEGEND_TEST_ID } from "./Legend.constants";

const Root = styled("div")({ display: "grid", gap: 8 });

const Title = styled("span")(({ theme }) => ({
  color: "var(--jsb-muted)",
  ...theme.typography.paneLabel,
}));

const Item = styled("li")({ display: "flex", alignItems: "center", gap: 8 });

const Sizes = styled("p")({ margin: 0, color: "var(--jsb-muted)" });

/**
 * The legend of the drawing: what the color of a line says, and what the sizes do.
 * @returns The legend.
 */
export function Legend(): ReactNode {
  return (
    <Root data-testid={LEGEND_TEST_ID}>
      <Title>Legend</Title>
      <RowList>
        {Object.values(EDGE_LOOKS).map(({ label, tone }) => (
          <Item key={tone}>
            <EdgeLine tone={tone} />
            {label}
          </Item>
        ))}
      </RowList>
      <Sizes>
        A bigger circle has more files, and a thicker edge more dependencies.
      </Sizes>
    </Root>
  );
}
