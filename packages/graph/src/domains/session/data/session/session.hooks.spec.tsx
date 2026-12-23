import { render } from "@testing-library/react";
import type { ReactNode } from "react";

import type { GraphEvaluation } from "@/contract";
import { setPathGlob } from "@/domains/session/helpers/graphOptions";
import {
  SMALL_ANALYSIS,
  evaluateSmallProject,
} from "@/shared/testing/analyses";

import {
  useAnalysis,
  useAnimations,
  useGraph,
  useGraphOptions,
  useIsStale,
  useSelection,
  useSessionActions,
  useSessionContent,
  useToggledNode,
  useViewId,
} from "./session.hooks";
import { renderHookInSession } from "./session.mock";

const NODE_ID = "element-type:component";
const STALE: GraphEvaluation = { status: "stale" };
const INVALID: GraphEvaluation = { status: "invalid", problems: [] };

/**
 * Silences the errors that React reports in the console when a component throws while rendering.
 */
function silenceReactErrors(): void {
  jest.spyOn(console, "error").mockReturnValue(undefined);
}

describe("Session hooks", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("the graph", () => {
    it("should give the graph of the analysis, the analysis and nothing selected", () => {
      // Arrange
      const { result } = renderHookInSession(() => ({
        graph: useGraph(),
        analysis: useAnalysis(),
        selection: useSelection(),
      }));

      // Act
      const { graph, analysis, selection } = result.current;

      // Assert
      expect(graph.metrics.files).toBe(SMALL_ANALYSIS.files.size);
      expect(analysis).toBe(SMALL_ANALYSIS);
      expect(selection).toBeNull();
    });

    it("should give the selection as the graph has it", () => {
      // Arrange
      const { result, actions } = renderHookInSession(() => ({
        graph: useGraph(),
        selection: useSelection(),
      }));

      // Act
      actions.select({ kind: "node", id: NODE_ID });

      // Assert
      const { graph, selection } = result.current;

      expect(selection).toStrictEqual({
        kind: "node",
        node: graph.nodes.find(({ id }) => id === NODE_ID),
      });
    });

    it("should give an edge that is selected as the graph has it", () => {
      // Arrange
      const { result, actions } = renderHookInSession(() => ({
        graph: useGraph(),
        selection: useSelection(),
      }));
      const [edge] = result.current.graph.edges;

      // Act
      actions.select({ kind: "edge", id: edge.id });

      // Assert
      expect(result.current.selection).toStrictEqual({ kind: "edge", edge });
    });
  });

  describe("useGraphOptions", () => {
    it("should give no option until the user changes one", () => {
      // Arrange
      const { result } = renderHookInSession(useGraphOptions);

      // Act
      const options = result.current;

      // Assert
      expect(options).toStrictEqual({});
    });

    it("should give the options that the actions change", () => {
      // Arrange
      const { result, actions } = renderHookInSession(useGraphOptions);

      // Act
      actions.changeOptions((options) => setPathGlob(options, "src/**"));

      // Assert
      expect(result.current).toStrictEqual({ pathGlob: "src/**" });
    });
  });

  describe("useToggledNode", () => {
    it("should give no node until the user opens or closes one", () => {
      // Arrange
      const { result } = renderHookInSession(useToggledNode);

      // Act
      const toggledNode = result.current;

      // Assert
      expect(toggledNode).toBeNull();
    });

    it("should give the node that was opened", () => {
      // Arrange
      const { result, actions } = renderHookInSession(useToggledNode);

      // Act
      actions.setExpanded(NODE_ID, true);

      // Assert
      expect(result.current).toStrictEqual({ id: NODE_ID, isExpanded: true });
    });

    it("should give the node that was closed", () => {
      // Arrange
      const { result, actions } = renderHookInSession(useToggledNode);
      actions.setExpanded(NODE_ID, true);

      // Act
      actions.setExpanded(NODE_ID, false);

      // Assert
      expect(result.current).toStrictEqual({ id: NODE_ID, isExpanded: false });
    });

    it("should forget the node when the options change in another way", () => {
      // Arrange
      const { result, actions } = renderHookInSession(useToggledNode);
      actions.setExpanded(NODE_ID, true);
      const before = result.current;

      // Act
      actions.changeOptions((options) => setPathGlob(options, "src/**"));

      // Assert
      expect(before).not.toBeNull();
      expect(result.current).toBeNull();
    });

    it("should keep the node that was opened with a stale evaluation", () => {
      // Arrange
      const { result, actions, receive } = renderHookInSession(useToggledNode);
      actions.setExpanded(NODE_ID, true);

      // Act
      receive(STALE);

      // Assert
      expect(result.current).toStrictEqual({ id: NODE_ID, isExpanded: true });
    });

    it("should forget the node that was opened with a new analysis, also when no option changes", () => {
      // Arrange
      const { result, actions, receive } = renderHookInSession(() => ({
        toggledNode: useToggledNode(),
        options: useGraphOptions(),
      }));
      actions.setExpanded(NODE_ID, true);
      receive(STALE);

      // Act
      receive({ status: "current", analysis: evaluateSmallProject() });

      // Assert
      expect(result.current).toStrictEqual({
        toggledNode: null,
        options: { expanded: [NODE_ID] },
      });
    });
  });

  describe("useViewId", () => {
    it("should give no view until the user chooses one", () => {
      // Arrange
      const { result } = renderHookInSession(useViewId);

      // Act
      const viewId = result.current;

      // Assert
      expect(viewId).toBeNull();
    });

    it("should give the view that the user chose", () => {
      // Arrange
      const { result, actions } = renderHookInSession(useViewId);

      // Act
      actions.showView("matrix");

      // Assert
      expect(result.current).toBe("matrix");
    });
  });

  describe("useAnimations", () => {
    it("should be auto until the user chooses", () => {
      // Arrange
      const { result } = renderHookInSession(useAnimations);

      // Act
      const animations = result.current;

      // Assert
      expect(animations).toBe("auto");
    });

    it.each(["on", "off"] as const)(
      "should be %s when the user chooses it, and auto again after it",
      (chosen) => {
        // Arrange
        const { result, results, actions } = renderHookInSession(useAnimations);

        // Act
        actions.setAnimations(chosen);
        actions.setAnimations("auto");

        // Assert
        expect(results).toEqual(["auto", chosen, "auto"]);
        expect(result.current).toBe("auto");
      }
    );
  });

  describe("useIsStale", () => {
    it("should say that a current analysis is up to date", () => {
      // Arrange
      const { result } = renderHookInSession(useIsStale);

      // Act
      const isStale = result.current;

      // Assert
      expect(isStale).toBe(false);
    });

    it("should say that what is shown is out of date with a stale evaluation", () => {
      // Arrange
      const { result, receive } = renderHookInSession(useIsStale);

      // Act
      receive(STALE);

      // Assert
      expect(result.current).toBe(true);
    });
  });

  describe("useSessionActions", () => {
    it("should not render a component that only acts when the state changes", () => {
      // Arrange
      const { actions, results } = renderHookInSession(useSessionActions);

      // Act
      actions.setExpanded(NODE_ID, true);
      actions.select({ kind: "node", id: NODE_ID });
      actions.showView("matrix");
      actions.setAnimations("off");

      // Assert
      expect(results).toHaveLength(1);
    });
  });

  describe("without what they read", () => {
    beforeEach(() => {
      silenceReactErrors();
    });

    it.each<[string, string, () => unknown, GraphEvaluation]>([
      ["useGraph", "loading", useGraph, STALE],
      ["useGraph", "invalid", useGraph, INVALID],
      ["useAnalysis", "loading", useAnalysis, STALE],
      ["useAnalysis", "invalid", useAnalysis, INVALID],
      ["useSelection", "loading", useSelection, STALE],
      ["useSelection", "invalid", useSelection, INVALID],
    ])(
      "should throw when %s is used while the session is %s",
      (_name, content, useHook, evaluation) => {
        // Act
        const read = () => renderHookInSession(useHook, { evaluation });

        // Assert
        expect(read).toThrow(`nothing to read while its session is ${content}`);
      }
    );

    it.each([
      ["the state", useSessionContent],
      ["the actions", useSessionActions],
    ])(
      "should throw when a component reads %s outside the provider",
      (_what, useHook) => {
        // Arrange
        /**
         * Reads the session with no provider around.
         * @returns Nothing to render.
         */
        function Orphan(): ReactNode {
          useHook();
          return null;
        }

        // Act
        const read = () => render(<Orphan />);

        // Assert
        expect(read).toThrow("outside SessionProvider");
      }
    );
  });
});
