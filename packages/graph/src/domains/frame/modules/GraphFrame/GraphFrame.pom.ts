import { Pom } from "@boundaries/ui-kit/testing";

import { EvaluationNotePom } from "@/domains/frame/ui/molecules/EvaluationNote/EvaluationNote.pom";
import { MetricsBarPom } from "@/domains/frame/ui/molecules/MetricsBar/MetricsBar.pom";
import { ViewTabsPom } from "@/domains/frame/ui/molecules/ViewTabs/ViewTabs.pom";
import { FrameLayoutPom } from "@/domains/frame/ui/templates/FrameLayout/FrameLayout.pom";

import { GRAPH_FRAME_TEST_ID } from "./GraphFrame.constants";

/** Page object of the frame of the graph. It composes the page objects of its parts */
export class GraphFramePom extends Pom {
  protected readonly defaultTestId = GRAPH_FRAME_TEST_ID;

  /**
   * The layout of the frame, which has the same root element.
   * @returns The page object of the layout.
   */
  get layout(): FrameLayoutPom {
    return this.childPom(FrameLayoutPom, { root: this.root });
  }

  /**
   * The tabs that choose the view.
   * @returns The page object of the tabs.
   */
  get tabs(): ViewTabsPom {
    return this.childPom(ViewTabsPom);
  }

  /**
   * The note that says why there is no graph, which is not rendered while there is one.
   * @returns The page object of the note.
   */
  get note(): EvaluationNotePom {
    return this.childPom(EvaluationNotePom);
  }

  /**
   * The metrics, which are not rendered while there is no graph.
   * @returns The page object of the metrics bar.
   */
  get metrics(): MetricsBarPom {
    return this.childPom(MetricsBarPom);
  }
}
