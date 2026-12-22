import { styled } from "@mui/material/styles";
import { memo } from "react";
import type { ReactNode } from "react";

import { DetailsTitle } from "@/domains/inspector/ui/atoms/DetailsTitle";
import { FigureList } from "@/domains/inspector/ui/atoms/FigureList";
import { InspectorButton } from "@/domains/inspector/ui/atoms/InspectorButton";
import { InspectorSection } from "@/domains/inspector/ui/molecules/InspectorSection";
import { DependencyList } from "@/domains/inspector/ui/organisms/DependencyList";
import { EdgeList } from "@/domains/inspector/ui/organisms/EdgeList";
import { formatNumber } from "@/shared/helpers/formatCount";
import { getGroupKindText, getGroupText } from "@/shared/ui/helpers/groupText";

import { NODE_DETAILS_TEST_ID } from "./NodeDetails.constants";
import type { NodeDetailsProps } from "./NodeDetails.types";

// The pane places the parts of the details
const Root = styled("div")({ display: "contents" });

const Actions = styled("div")({ display: "flex", flexWrap: "wrap", gap: 8 });

/**
 * The details of a node.
 * @param props NodeDetails props.
 * @param props.inspection What there is to tell of the node.
 * @param props.onSelect Called with the edge that the user selects.
 * @param props.onExpand Called when the user opens or closes the node.
 * @param props.onOpen Called with the file or the dependency that the user asks to open.
 * @returns The details.
 */
function NodeDetailsContent({
  inspection,
  onSelect,
  onExpand,
  onOpen,
}: Readonly<NodeDetailsProps>): ReactNode {
  const { node, size, path, dependsOn, usedBy, inside } = inspection;
  const { id, expandable, expanded, childCount, fanIn, fanOut } = node;
  const opensFile = path !== undefined && onOpen !== undefined;

  return (
    <Root data-testid={NODE_DETAILS_TEST_ID}>
      <DetailsTitle kind={getGroupKindText(node)} title={getGroupText(node)} />
      <FigureList
        figures={[
          {
            label: size.unit === "files" ? "Files" : "Modules",
            value: size.count,
          },
          { label: "Used by", value: fanIn },
          { label: "Depends on", value: fanOut },
        ]}
      />
      {expandable || opensFile ? (
        <Actions>
          {expandable ? (
            <InspectorButton
              label={
                expanded
                  ? "Collapse"
                  : `Expand into ${formatNumber(childCount)}`
              }
              onPress={() => onExpand(id, !expanded)}
            />
          ) : null}
          {opensFile ? (
            <InspectorButton
              label="Open file"
              onPress={() => onOpen({ kind: "file", path })}
            />
          ) : null}
        </Actions>
      ) : null}
      <InspectorSection label="Depends on" total={dependsOn.length}>
        <EdgeList edges={dependsOn} nodeId={id} onSelect={onSelect} />
      </InspectorSection>
      <InspectorSection label="Used by" total={usedBy.length}>
        <EdgeList edges={usedBy} nodeId={id} onSelect={onSelect} />
      </InspectorSection>
      <InspectorSection label="Inside" total={inside.length} startsClosed>
        <DependencyList dependencies={inside} onOpen={onOpen} />
      </InspectorSection>
    </Root>
  );
}

/** The details of a node: what it is, its figures, the button that opens or closes it, its edges in each direction and the dependencies inside it. It renders again only when they change, because its lists can be long and the session changes for other reasons too */
export const NodeDetails = memo(NodeDetailsContent);
