import { STATE_TEXT } from "@boundaries/ui-kit";
import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";

import { EdgeLine } from "@/domains/inspector/ui/atoms/EdgeLine";
import { InspectorRow } from "@/domains/inspector/ui/atoms/InspectorRow";
import { getEdgeTexts } from "@/domains/inspector/ui/helpers/inspectionText";
import { formatNumber } from "@/shared/helpers/formatCount";
import { EDGE_LOOKS } from "@/shared/ui/helpers/edgeLook";

import { EDGE_ROW_TEST_ID } from "./EdgeRow.constants";
import type { EdgeRowProps } from "./EdgeRow.types";

const Disallowed = styled("span")({ color: STATE_TEXT.bad });

/**
 * An edge in a list of the inspector, or a pair of them: the line that draws it, its ends, and how many dependencies it has, with the disallowed ones before, as `3 of 8`.
 * @param props EdgeRow props.
 * @param props.edge The edge.
 * @param props.nodeId The id of the node whose edges the list has.
 * @param props.isPair Whether the row is about both directions.
 * @param props.onSelect Called when the user selects the edge.
 * @param props.testId The test id of the root element, in place of the default one.
 * @returns The row.
 */
export function EdgeRow({
  edge,
  nodeId,
  isPair,
  onSelect,
  testId = EDGE_ROW_TEST_ID,
}: Readonly<EdgeRowProps>): ReactNode {
  const { total, disallowed, state } = edge;
  const { short, full } = getEdgeTexts(edge, { nodeId, isPair });

  return (
    <InspectorRow
      marker={<EdgeLine {...EDGE_LOOKS[state]} />}
      text={short}
      fullText={full}
      detail={
        <>
          {disallowed > 0 ? (
            <Disallowed>{`${formatNumber(disallowed)} of `}</Disallowed>
          ) : null}
          {formatNumber(total)}
        </>
      }
      onPress={onSelect}
      testId={testId}
    />
  );
}
