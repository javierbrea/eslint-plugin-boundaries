import type { GraphNode } from "@boundaries/graph-data";
import { styled } from "@mui/material/styles";
import { memo } from "react";
import type { ReactNode } from "react";

import { DetailsTitle } from "@/domains/inspector/ui/atoms/DetailsTitle";
import { FigureList } from "@/domains/inspector/ui/atoms/FigureList";
import { InspectorButton } from "@/domains/inspector/ui/atoms/InspectorButton";
import { getEdgeTexts } from "@/domains/inspector/ui/helpers/inspectionText";
import { DependencyList } from "@/domains/inspector/ui/organisms/DependencyList";
import { formatNumber } from "@/shared/helpers/formatCount";
import { getGroupText, getShortName } from "@/shared/ui/helpers/groupText";

import { EDGE_DETAILS_TEST_ID } from "./EdgeDetails.constants";
import type { EdgeDetailsProps } from "./EdgeDetails.types";

// The pane places the parts of the details
const Root = styled("div")({ display: "contents" });

const Actions = styled("div")({ display: "flex", flexWrap: "wrap", gap: 8 });

/**
 * The details of an edge.
 * @param props EdgeDetails props.
 * @param props.inspection What there is to tell of the edge.
 * @param props.onSelect Called with the end of the edge, or the edge in the other direction, that the user selects.
 * @param props.onOpen Called with the dependency that the user asks to open.
 * @returns The details.
 */
function EdgeDetailsContent({
  inspection,
  onSelect,
  onOpen,
}: Readonly<EdgeDetailsProps>): ReactNode {
  const { edge, from, to, opposite, dependencies } = inspection;
  const { allowed, disallowed } = edge.verdicts;

  const renderEnd = (node: GraphNode): ReactNode => (
    <InspectorButton
      label={getShortName(node)}
      accessibleName={`Select ${getShortName(node)}`}
      title={getGroupText(node)}
      onPress={() => onSelect({ kind: "node", id: node.id })}
    />
  );

  return (
    <Root data-testid={EDGE_DETAILS_TEST_ID}>
      <DetailsTitle
        kind="Dependencies"
        title={getEdgeTexts({ from, to }).full}
      />
      <FigureList
        figures={[
          { label: "Total", value: dependencies.length },
          { label: "Allowed", value: allowed },
          { label: "Disallowed", value: disallowed, tone: "bad" },
        ]}
      />
      <Actions>
        {renderEnd(from)}
        {renderEnd(to)}
        {opposite === undefined ? null : (
          <InspectorButton
            label={`Opposite direction (${formatNumber(opposite.dependencies.length)})`}
            onPress={() => onSelect({ kind: "edge", id: opposite.id })}
          />
        )}
      </Actions>
      <DependencyList dependencies={dependencies} onOpen={onOpen} />
    </Root>
  );
}

/** The details of an edge: its ends, its figures, the edge in the other direction and every dependency of it. It renders again only when they change, because its list can be long and the session changes for other reasons too */
export const EdgeDetails = memo(EdgeDetailsContent);
