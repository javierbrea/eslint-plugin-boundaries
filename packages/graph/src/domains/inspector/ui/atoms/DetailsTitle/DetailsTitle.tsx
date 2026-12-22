import { SectionTitle } from "@boundaries/ui-kit";
import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";

import type { DetailsTitleProps } from "./DetailsTitle.types";

const Root = styled("div")({ display: "grid", gap: 6 });

const Kind = styled("span")(({ theme }) => ({
  color: "var(--jsb-muted)",
  ...theme.typography.paneLabel,
}));

/**
 * The title of what is selected: what it is, over its name.
 * @param props DetailsTitle props.
 * @param props.kind What is selected.
 * @param props.title Its name.
 * @returns The title.
 */
export function DetailsTitle({
  kind,
  title,
}: Readonly<DetailsTitleProps>): ReactNode {
  return (
    <Root>
      {kind === undefined ? null : <Kind>{kind}</Kind>}
      <SectionTitle>{title}</SectionTitle>
    </Root>
  );
}
