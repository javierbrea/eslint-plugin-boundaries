import { ThemeRoot } from "@boundaries/ui-kit";
import { useEffect } from "react";
import type { ReactNode } from "react";

import type { GraphEvaluation } from "@/contract";
import { useGraph } from "@/domains/session/data/session";
import {
  SMALL_EVALUATION,
  renderInSession,
} from "@/domains/session/data/session/session.mock";
import type { SessionRender } from "@/domains/session/data/session/session.mock";
import { setPathGlob } from "@/domains/session/helpers/graphOptions";

import { GraphFrame } from "./GraphFrame";
import { GraphFramePom } from "./GraphFrame.pom";
import type { GraphFrameProps, GraphView } from "./GraphFrame.types";

const STALE: GraphEvaluation = { status: "stale" };
const PROBLEM = { title: "It is not valid JSON5", detail: "Line 3" };
const INVALID: GraphEvaluation = { status: "invalid", problems: [PROBLEM] };

/** What the probes of the views and of the slots do, in order */
const events: string[] = [];

/**
 * Makes a component that says how many nodes the graph has, which it can only do while there is one, and records when it mounts and unmounts.
 * @param title What it says that it is.
 * @returns The component.
 */
function createProbe(title: string): () => ReactNode {
  return function Probe(): ReactNode {
    const { nodes } = useGraph();

    useEffect(() => {
      events.push(`${title} mounted`);
      return () => {
        events.push(`${title} unmounted`);
      };
    }, []);

    return <p>{`${title} of ${nodes.length} nodes`}</p>;
  };
}

const MAP: GraphView = { id: "map", label: "Map", View: createProbe("Map") };
const MATRIX: GraphView = {
  id: "matrix",
  label: "Matrix",
  View: createProbe("Matrix"),
};
const Filters = createProbe("Filters");
const Inspector = createProbe("Inspector");

/**
 * Renders the frame with two views, in a session.
 * @param evaluation The evaluation that the session starts with; the one of the small project when it is not given.
 * @param changes What differs from the props of that frame.
 * @returns The page object of the frame and what drives the session.
 */
function renderFrame(
  evaluation?: GraphEvaluation,
  changes: Partial<GraphFrameProps> = {}
): SessionRender & { frame: GraphFramePom } {
  const session = renderInSession(
    <ThemeRoot>
      <GraphFrame views={[MAP, MATRIX]} {...changes} />
    </ThemeRoot>,
    { evaluation }
  );

  return { ...session, frame: new GraphFramePom() };
}

describe("GraphFrame", () => {
  beforeEach(() => {
    events.length = 0;
  });

  describe("the views", () => {
    it("should mount only the first view until the user chooses another", () => {
      // Arrange
      const { frame } = renderFrame();

      // Act
      const { layout, tabs } = frame;

      // Assert
      expect(events).toEqual(["Map mounted"]);
      expect(tabs.labels).toEqual(["Map", "Matrix"]);
      expect(tabs.selectedLabels).toEqual(["Map"]);
      expect(layout.viewText).toBe("Map of 6 nodes");
      expect(layout.panelLabel).toBe("Map");
    });

    it("should mount only the view that the user chooses", () => {
      // Arrange
      const { frame } = renderFrame();

      // Act
      frame.tabs.select("Matrix");

      // Assert
      expect(events).toEqual([
        "Map mounted",
        "Map unmounted",
        "Matrix mounted",
      ]);
      expect(frame.tabs.selectedLabels).toEqual(["Matrix"]);
      expect(frame.layout.viewText).toBe("Matrix of 6 nodes");
      expect(frame.layout.panelLabel).toBe("Matrix");
    });

    it("should draw the tab of the only view", () => {
      // Arrange
      const { frame } = renderFrame(undefined, { views: [MAP] });

      // Act
      const { labels, selectedLabels } = frame.tabs;

      // Assert
      expect(labels).toEqual(["Map"]);
      expect(selectedLabels).toEqual(["Map"]);
    });

    it("should show the first view when the one that was chosen is not registered", () => {
      // Arrange
      const { frame, actions } = renderFrame();

      // Act
      actions.showView("gone");

      // Assert
      expect(frame.tabs.selectedLabels).toEqual(["Map"]);
      expect(frame.layout.viewText).toBe("Map of 6 nodes");
    });

    it("should tie the tab on screen to the panel of the view", () => {
      // Arrange
      const { frame } = renderFrame();

      // Act
      const { panelId } = frame.layout;

      // Assert
      expect(panelId).not.toBe("");
      expect(frame.tabs.controls).toEqual([panelId, null]);
    });

    it("should link to the guide when it has its URL", () => {
      // Arrange
      const { frame } = renderFrame(undefined, { guideUrl: "/docs/graph" });

      // Act
      const { guideHref } = frame.tabs;

      // Assert
      expect(guideHref).toBe("/docs/graph");
    });
  });

  describe("the settings", () => {
    it("should keep in the session what the user picks, and leave the view mounted", async () => {
      // Arrange
      const { frame, session } = renderFrame();
      const { settings } = frame.tabs;
      const { animations } = session.current;
      settings.open();

      // Act
      settings.pick("Off");
      await settings.waitUntilClosed();
      settings.open();

      // Assert
      expect(animations).toBe("auto");
      expect(session.current.animations).toBe("off");
      expect(settings.checkedLabels).toEqual(["Off"]);
      expect(events).toEqual(["Map mounted"]);
    });

    it.each([
      ["the project is evaluated for the first time", STALE],
      ["the config is invalid", INVALID],
    ])("should be there while %s", (_case, first) => {
      // Arrange
      const { frame, session } = renderFrame(first);
      const { settings } = frame.tabs;

      // Act
      settings.open();
      settings.pick("On");

      // Assert
      expect(frame.note.isRendered).toBe(true);
      expect(session.current.animations).toBe("on");
    });
  });

  describe("the slots", () => {
    it("should place the filters and the inspector around the view", () => {
      // Arrange
      const { frame } = renderFrame(undefined, {
        filters: <Filters />,
        inspector: <Inspector />,
      });

      // Act
      const { rowTexts, inspectorText } = frame.layout;

      // Assert
      expect(rowTexts[1]).toBe("Filters of 6 nodes");
      expect(inspectorText).toBe("Inspector of 6 nodes");
    });

    it.each([
      ["the project is evaluated for the first time", STALE],
      ["the config is invalid", INVALID],
    ])("should mount nothing that reads the graph while %s", (_case, first) => {
      // Arrange
      const { frame } = renderFrame(first, {
        filters: <Filters />,
        inspector: <Inspector />,
      });

      // Act
      const { layout, metrics, tabs } = frame;

      // Assert
      expect(events).toEqual([]);
      expect(layout.inspectorText).toBeNull();
      expect(metrics.isRendered).toBe(false);
      expect(tabs.labels).toEqual(["Map", "Matrix"]);
    });
  });

  describe("the evaluation", () => {
    it("should say that the project is being evaluated until the first graph", () => {
      // Arrange
      const { frame, receive } = renderFrame(STALE);
      const { isStatus, title } = frame.note;

      // Act
      receive(SMALL_EVALUATION);

      // Assert
      expect(isStatus).toBe(true);
      expect(title).toBe("Evaluating the project…");
      expect(frame.note.isRendered).toBe(false);
      expect(frame.layout.viewText).toBe("Map of 6 nodes");
    });

    it("should say why the config is invalid instead of the graph, and recover", () => {
      // Arrange
      const { frame, receive } = renderFrame();

      // Act
      receive(INVALID);
      const { isAlert, problems } = frame.note;
      const { isRendered: hasMetrics } = frame.metrics;
      receive(SMALL_EVALUATION);

      // Assert
      expect(isAlert).toBe(true);
      expect(problems).toEqual([PROBLEM]);
      expect(hasMetrics).toBe(false);
      expect(frame.note.isRendered).toBe(false);
      expect(frame.metrics.isRendered).toBe(true);
    });

    it("should keep the view mounted and mark it as out of date with a stale evaluation", () => {
      // Arrange
      const { frame, receive } = renderFrame();
      const { announcement } = frame.tabs;

      // Act
      receive(STALE);

      // Assert
      expect(announcement).toBe("");
      expect(frame.tabs.announcement).toBe(
        "Out of date: the project has changed"
      );
      expect(events).toEqual(["Map mounted"]);
    });

    it("should keep why the config is invalid and mark it as out of date with a stale evaluation", () => {
      // Arrange
      const { frame, receive } = renderFrame(INVALID);
      const { announcement } = frame.tabs;

      // Act
      receive(STALE);

      // Assert
      expect(announcement).toBe("");
      expect(frame.tabs.announcement).toBe(
        "Out of date: the project has changed"
      );
      expect(frame.note.problems).toEqual([PROBLEM]);
    });
  });

  describe("the focus", () => {
    it.each([
      ["the project is evaluated for the first time", STALE],
      ["the config is invalid", INVALID],
    ])(
      "should go from the note that says that %s to the panel of the view when the graph takes its place",
      (_case, first) => {
        // Arrange
        const { frame, receive } = renderFrame(first);
        frame.note.focus();
        const { isFocused } = frame.note;

        // Act
        receive(SMALL_EVALUATION);

        // Assert
        expect(isFocused).toBe(true);
        expect(frame.note.isRendered).toBe(false);
        expect(frame.layout.isPanelFocused).toBe(true);
      }
    );

    it.each([
      ["the graph gives way to why the config is invalid", undefined, INVALID],
      ["the graph takes the place of the note", INVALID, SMALL_EVALUATION],
    ])("should stay in a tab when %s", (_case, first, next) => {
      // Arrange
      const { frame, receive } = renderFrame(first);
      frame.tabs.focus("Map");

      // Act
      receive(next);

      // Assert
      expect(frame.note.isRendered).toBe(next === INVALID);
      expect(frame.tabs.focusedLabel).toBe("Map");
    });
  });

  describe("the mark of what is out of date", () => {
    it("should not be there while the project is evaluated for the first time, which the note says", () => {
      // Arrange
      const { frame } = renderFrame(STALE);

      // Act
      const { announcement } = frame.tabs;

      // Assert
      expect(announcement).toBe("");
      expect(frame.note.title).toBe("Evaluating the project…");
    });
  });

  describe("the metrics", () => {
    it("should be the ones of the graph with the current options", () => {
      // Arrange
      const { frame, actions } = renderFrame();
      const [files] = frame.metrics.figures;

      // Act
      actions.changeOptions((options) =>
        setPathGlob(options, "src/modules/**")
      );

      // Assert
      expect(files).toBe("10 files");
      expect(frame.metrics.figures[0]).toBe("3 files");
    });
  });
});
