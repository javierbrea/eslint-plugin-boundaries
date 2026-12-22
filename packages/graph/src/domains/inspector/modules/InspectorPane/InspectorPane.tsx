import { memo, useMemo } from "react";
import type { ReactNode } from "react";

import type { GraphTarget } from "@/contract";
import { inspect } from "@/domains/inspector/helpers/inspection";
import type { Inspection } from "@/domains/inspector/helpers/inspection";
import { getSelectionText } from "@/domains/inspector/ui/helpers/inspectionText";
import { EdgeDetails } from "@/domains/inspector/ui/organisms/EdgeDetails";
import { NodeDetails } from "@/domains/inspector/ui/organisms/NodeDetails";
import { Overview } from "@/domains/inspector/ui/organisms/Overview";
import { InspectorLayout } from "@/domains/inspector/ui/templates/InspectorLayout";
import {
  useAnalysis,
  useGraph,
  useOpenTarget,
  useSelection,
  useSessionActions,
} from "@/domains/session/data/session";
import type { GraphSelection } from "@/domains/session/helpers/selection";

import { INSPECTOR_PANE_TEST_ID } from "./InspectorPane.constants";

/**
 * Tells what is selected from anything else that can be.
 * @param inspection What there is to tell.
 * @returns The kind of what is selected and its id, which only another node or another edge has.
 */
function getContentId(inspection: Inspection): string {
  switch (inspection.kind) {
    case "node":
      return `node ${inspection.node.id}`;
    case "edge":
      return `edge ${inspection.edge.id}`;
    default:
      return "overview";
  }
}

/** Props of {@link InspectorContent} */
type InspectorContentProps = {
  /** What there is to tell */
  readonly inspection: Inspection;
  /** Selects a node or an edge */
  readonly onSelect: (selection: GraphSelection) => void;
  /** Opens or closes a node */
  readonly onExpand: (id: string, isExpanded: boolean) => void;
  /** Asks the host to open a file or a dependency, when it can */
  readonly onOpen?: (target: GraphTarget) => void;
};

/**
 * Picks what draws what there is to tell.
 * @param props InspectorContent props.
 * @param props.inspection What there is to tell.
 * @param props.onSelect Selects a node or an edge.
 * @param props.onExpand Opens or closes a node.
 * @param props.onOpen Asks the host to open a file or a dependency.
 * @returns The details of the node or of the edge that is selected, or the overview when nothing is.
 */
function InspectorContent({
  inspection,
  onSelect,
  onExpand,
  onOpen,
}: InspectorContentProps): ReactNode {
  switch (inspection.kind) {
    case "node":
      return (
        <NodeDetails
          inspection={inspection}
          onSelect={onSelect}
          onExpand={onExpand}
          onOpen={onOpen}
        />
      );
    case "edge":
      return (
        <EdgeDetails
          inspection={inspection}
          onSelect={onSelect}
          onOpen={onOpen}
        />
      );
    default:
      return (
        <Overview inspection={inspection} onSelect={onSelect} onOpen={onOpen} />
      );
  }
}

/**
 * The inspector: what the project depends on around what is selected, or an overview of the project when nothing is. Its lists are complete, so that what a view draws can be read with the keyboard and with a screen reader.
 * @returns The inspector.
 */
function InspectorPaneContent(): ReactNode {
  const graph = useGraph();
  const analysis = useAnalysis();
  const selection = useSelection();
  const openTarget = useOpenTarget();
  const { select, setExpanded } = useSessionActions();

  const inspection = useMemo(
    () => inspect(graph, analysis, selection),
    [graph, analysis, selection]
  );

  return (
    <InspectorLayout
      contentId={getContentId(inspection)}
      announcement={getSelectionText(inspection)}
      onClear={selection === null ? undefined : () => select(null)}
      testId={INSPECTOR_PANE_TEST_ID}
    >
      <InspectorContent
        inspection={inspection}
        onSelect={select}
        onExpand={setExpanded}
        onOpen={openTarget}
      />
    </InspectorLayout>
  );
}

/** The inspector pane. It takes no props, so it renders again only when the session changes, and not each time that the host renders the graph */
export const InspectorPane = memo(InspectorPaneContent);
