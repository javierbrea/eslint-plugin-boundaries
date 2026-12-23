import { Note } from "@boundaries/ui-kit";
import { styled } from "@mui/material/styles";
import { memo } from "react";
import type { ReactNode } from "react";

import { InspectorRow } from "@/domains/inspector/ui/atoms/InspectorRow";
import { RowList } from "@/domains/inspector/ui/atoms/RowList";
import { FileRow } from "@/domains/inspector/ui/molecules/FileRow";
import { InspectorSection } from "@/domains/inspector/ui/molecules/InspectorSection";
import { Legend } from "@/domains/inspector/ui/molecules/Legend";
import { EdgeList } from "@/domains/inspector/ui/organisms/EdgeList";
import { getPolicyText } from "@/shared/ui/helpers/policyText";

import { OVERVIEW_TEST_ID } from "./Overview.constants";
import type { OverviewProps } from "./Overview.types";

// The pane places the parts of the overview
const Root = styled("div")({ display: "contents" });

/**
 * The overview of the project.
 * @param props Overview props.
 * @param props.inspection What there is to tell of the project.
 * @param props.onSelect Called with the edge that the user selects.
 * @param props.onOpen Called with the file that the user asks to open.
 * @returns The overview.
 */
function OverviewContent({
  inspection,
  onSelect,
  onOpen,
}: Readonly<OverviewProps>): ReactNode {
  const { disallowed, pairs, unusedPolicies, unknownFiles } = inspection;

  return (
    <Root data-testid={OVERVIEW_TEST_ID}>
      <Note>
        Select a circle to see what it touches, or an edge to list its
        dependencies. The + of a circle shows what it holds.
      </Note>
      <InspectorSection label="Disallowed" total={disallowed.length}>
        <EdgeList edges={disallowed} onSelect={onSelect} />
      </InspectorSection>
      <InspectorSection label="In both directions" total={pairs.length}>
        <EdgeList edges={pairs} arePairs onSelect={onSelect} />
      </InspectorSection>
      <InspectorSection
        label="Policies that decide nothing"
        total={unusedPolicies.length}
        startsClosed
      >
        <RowList>
          {unusedPolicies.map((policy) => (
            <li key={policy.index}>
              <InspectorRow text={getPolicyText(policy)} />
            </li>
          ))}
        </RowList>
      </InspectorSection>
      <InspectorSection
        label="Unknown files"
        total={unknownFiles.length}
        startsClosed
      >
        <RowList>
          {unknownFiles.map((path) => (
            <li key={path}>
              <FileRow
                path={path}
                onOpen={onOpen && (() => onOpen({ kind: "file", path }))}
              />
            </li>
          ))}
        </RowList>
      </InspectorSection>
      <Legend />
    </Root>
  );
}

/** What the inspector says when nothing is selected: how to select, what needs attention in the project and the legend. It renders again only when they change, because its lists can be long and the session changes for other reasons too */
export const Overview = memo(OverviewContent);
