import { ThemeRoot } from "@boundaries/ui-kit";
import type { ReactNode } from "react";

import type { GraphProps } from "@/contract";
import { FiltersBar } from "@/domains/filters/modules/FiltersBar";
import { GraphFrame } from "@/domains/frame/modules/GraphFrame";
import { InspectorPane } from "@/domains/inspector/modules/InspectorPane";
import { SessionProvider } from "@/domains/session/data/session";

import { GRAPH_TEST_ID } from "./Graph.constants";
import { GRAPH_VIEWS } from "./Graph.views";

/**
 * The architecture graph of a project: draws what its files are and what depends on what, from the evaluation of the project against a boundaries config. The host owns the page and its theme, and evaluates the project. The graph fills its container.
 * @param props Graph props.
 * @param props.evaluation What the host knows about the evaluation of the project.
 * @param props.onOpen Called when the user asks to open a file or a dependency; without it the graph offers no way to open them.
 * @param props.guideUrl URL of the guide of the graph; without it the graph draws no link to it.
 * @returns The graph.
 */
export function Graph({
  evaluation,
  onOpen,
  guideUrl,
}: Readonly<GraphProps>): ReactNode {
  return (
    <ThemeRoot testId={GRAPH_TEST_ID}>
      <SessionProvider evaluation={evaluation} onOpen={onOpen}>
        <GraphFrame
          views={GRAPH_VIEWS}
          filters={<FiltersBar />}
          inspector={<InspectorPane />}
          guideUrl={guideUrl}
        />
      </SessionProvider>
    </ThemeRoot>
  );
}
