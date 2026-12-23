import { aggregateProject } from "@boundaries/graph-data";
import { render } from "@testing-library/react";

import type { GraphEvaluation, GraphProps, GraphTarget } from "@/contract";
import {
  setGroupBy,
  setListFilter,
  setPathGlob,
} from "@/domains/session/helpers/graphOptions";
import {
  OTHER_POLICIES_ANALYSIS,
  SMALL_ANALYSIS,
  evaluateSmallProject,
} from "@/shared/testing/analyses";

import {
  useAnimations,
  useGraphOptions,
  useIsStale,
  useOpenTarget,
  useSessionContent,
} from "./session.hooks";
import { SMALL_EVALUATION, renderHookInSession } from "./session.mock";
import type { OpenTarget, SessionContent } from "./session.types";
import { SessionProvider } from "./SessionProvider";

// The real aggregation, which also counts its calls
jest.mock<{ aggregateProject: typeof aggregateProject }>(
  "@boundaries/graph-data",
  () => {
    const actual = jest.requireActual<{
      aggregateProject: typeof aggregateProject;
    }>("@boundaries/graph-data");

    return {
      ...actual,
      aggregateProject: jest.fn(actual.aggregateProject),
    };
  }
);

const COMPONENT_ID = "element-type:component";
const MODULE_ID = "element-type:module";
const STALE: GraphEvaluation = { status: "stale" };
const PROBLEMS = [{ title: "It is not valid JSON5", detail: "Line 3" }];
const INVALID: GraphEvaluation = { status: "invalid", problems: PROBLEMS };

/**
 * Reads what the session shows, its options and whether it is out of date.
 * @returns The three of them.
 */
function useShown() {
  return {
    content: useSessionContent(),
    options: useGraphOptions(),
    isStale: useIsStale(),
  };
}

/**
 * Renders what a session shows.
 * @param evaluation The evaluation that it starts with, which is the one of the small project when it is not given.
 * @returns The render.
 */
function renderShown(evaluation?: GraphEvaluation) {
  return renderHookInSession(useShown, { evaluation });
}

/**
 * Groups by element and leaves only the disallowed dependencies, as a user does.
 * @param session The session.
 * @param session.actions What the user can do.
 */
function chooseOptions({ actions }: ReturnType<typeof renderShown>): void {
  actions.changeOptions((options) =>
    setListFilter(
      setGroupBy(options, { kind: "element" }),
      "verdicts",
      ["disallowed"],
      ["allowed", "disallowed"]
    )
  );
}

/**
 * Reads the ids of the nodes of the graph that a session shows.
 * @param content What the session shows.
 * @returns The ids, or nothing when it shows no graph.
 */
function getNodeIds(content: SessionContent): string[] {
  return content.status === "ready"
    ? content.graph.nodes.map(({ id }) => id)
    : [];
}

describe("SessionProvider", () => {
  describe("the three statuses", () => {
    it("should show the graph of a current analysis", () => {
      // Arrange
      const { result } = renderShown();

      // Act
      const { isStale, content } = result.current;

      // Assert
      expect(isStale).toBe(false);
      expect(content).toMatchObject({
        status: "ready",
        analysis: SMALL_ANALYSIS,
        selection: null,
      });
      expect(getNodeIds(content)).toContain(COMPONENT_ID);
    });

    it("should be loading when the project is evaluated for the first time", () => {
      // Arrange
      const { result } = renderShown(STALE);

      // Act
      const { content } = result.current;

      // Assert
      expect(content).toStrictEqual({ status: "loading" });
    });

    it("should keep the graph, out of date, with a stale evaluation", () => {
      // Arrange
      const { result, receive } = renderShown();
      const { content } = result.current;

      // Act
      receive(STALE);

      // Assert
      expect(result.current.content).toBe(content);
      expect(result.current.isStale).toBe(true);
    });

    it("should be up to date again with the new analysis", () => {
      // Arrange
      const analysis = evaluateSmallProject();
      const { result, receive } = renderShown();
      receive(STALE);

      // Act
      receive({ status: "current", analysis });

      // Assert
      expect(result.current.isStale).toBe(false);
      expect(result.current.content).toHaveProperty("analysis", analysis);
    });

    it("should never show the previous graph as up to date", () => {
      // Arrange
      const { receive, results } = renderShown();
      receive(STALE);
      const rendersBefore = results.length;

      // Act
      receive({ status: "current", analysis: OTHER_POLICIES_ANALYSIS });

      // Assert
      expect(results.slice(rendersBefore)).toEqual([
        {
          content: expect.objectContaining({
            analysis: OTHER_POLICIES_ANALYSIS,
          }),
          options: {},
          isStale: false,
        },
      ]);
    });

    it("should show why the config is invalid when there is no analysis yet", () => {
      // Arrange
      const { result } = renderShown(INVALID);

      // Act
      const { content } = result.current;

      // Assert
      expect(content).toStrictEqual({ status: "invalid", problems: PROBLEMS });
    });

    it("should show the graph once a config that was invalid from the start is fixed", () => {
      // Arrange
      const { result, receive } = renderShown(INVALID);

      // Act
      receive(SMALL_EVALUATION);

      // Assert
      expect(result.current.content.status).toBe("ready");
    });

    it("should show why the config is invalid instead of the last graph", () => {
      // Arrange
      const session = renderShown();
      chooseOptions(session);

      // Act
      session.receive(INVALID);

      // Assert
      expect(session.result.current.content).toStrictEqual({
        status: "invalid",
        problems: PROBLEMS,
      });
    });

    it("should recover with the options of the user once the config is fixed", () => {
      // Arrange
      const session = renderShown();
      chooseOptions(session);
      const { options: chosen } = session.result.current;
      session.receive(INVALID);

      // Act
      session.receive({ status: "current", analysis: evaluateSmallProject() });

      // Assert
      expect(session.result.current.content.status).toBe("ready");
      expect(session.result.current.options).toBe(chosen);
      expect(chosen).toStrictEqual({
        groupBy: { kind: "element" },
        verdicts: ["disallowed"],
      });
    });

    it("should keep showing why the config is invalid, out of date, with a stale evaluation", () => {
      // Arrange
      const { result, receive } = renderShown(INVALID);

      // Act
      receive(STALE);

      // Assert
      expect(result.current.content.status).toBe("invalid");
      expect(result.current.isStale).toBe(true);
    });
  });

  describe("the aggregation", () => {
    it("should aggregate once when it mounts", () => {
      // Act
      renderShown();

      // Assert
      expect(aggregateProject).toHaveBeenCalledTimes(1);
      expect(aggregateProject).toHaveBeenLastCalledWith(SMALL_ANALYSIS, {});
    });

    it("should not aggregate without an analysis", () => {
      // Arrange
      const { receive } = renderShown(STALE);

      // Act
      receive(INVALID);

      // Assert
      expect(aggregateProject).not.toHaveBeenCalled();
    });

    it("should aggregate again when the options change", () => {
      // Arrange
      const { actions } = renderShown();

      // Act
      actions.changeOptions((options) => setPathGlob(options, "src/**"));

      // Assert
      expect(aggregateProject).toHaveBeenCalledTimes(2);
      expect(aggregateProject).toHaveBeenLastCalledWith(SMALL_ANALYSIS, {
        pathGlob: "src/**",
      });
    });

    it("should aggregate again when the analysis changes", () => {
      // Arrange
      const analysis = evaluateSmallProject();
      const { receive } = renderShown();

      // Act
      receive({ status: "current", analysis });

      // Assert
      expect(aggregateProject).toHaveBeenCalledTimes(2);
      expect(aggregateProject).toHaveBeenLastCalledWith(analysis, {});
    });

    it("should aggregate a new analysis once, with the options already adjusted to it", () => {
      // Arrange
      const { actions, receive, results } = renderShown();
      actions.changeOptions((options) =>
        setListFilter(options, "policies", [0], [0, 1])
      );
      jest.mocked(aggregateProject).mockClear();
      const rendersBefore = results.length;

      // Act
      receive({ status: "current", analysis: OTHER_POLICIES_ANALYSIS });

      // Assert
      expect(jest.mocked(aggregateProject).mock.calls).toEqual([
        [OTHER_POLICIES_ANALYSIS, {}],
      ]);
      expect(
        results.slice(rendersBefore).map(({ options }) => options)
      ).toEqual([{}]);
    });

    it.each<[string, (render: ReturnType<typeof renderShown>) => void]>([
      [
        "a selection",
        ({ actions }) => actions.select({ kind: "node", id: COMPONENT_ID }),
      ],
      ["a change of view", ({ actions }) => actions.showView("matrix")],
      ["a stale evaluation", ({ receive }) => receive(STALE)],
      [
        "the same analysis in another evaluation",
        ({ receive }) =>
          receive({ status: "current", analysis: SMALL_ANALYSIS }),
      ],
      [
        "opening a node that is open",
        ({ actions }) => actions.setExpanded(MODULE_ID, true),
      ],
    ])("should not aggregate again with %s", (_change, change) => {
      // Arrange
      const session = renderShown();
      session.actions.setExpanded(MODULE_ID, true);
      jest.mocked(aggregateProject).mockClear();

      // Act
      change(session);

      // Assert
      expect(aggregateProject).not.toHaveBeenCalled();
    });
  });

  describe("the animations", () => {
    /**
     * Renders what a session shows and when it animates it.
     * @returns The render.
     */
    function renderAnimated() {
      return renderHookInSession(() => ({
        ...useShown(),
        animations: useAnimations(),
      }));
    }

    it("should change nothing of what is shown, nor aggregate it again", () => {
      // Arrange
      const { result, actions } = renderAnimated();
      const { content, options } = result.current;
      jest.mocked(aggregateProject).mockClear();

      // Act
      actions.setAnimations("off");

      // Assert
      expect(result.current.animations).toBe("off");
      expect(result.current.content).toBe(content);
      expect(result.current.options).toBe(options);
      expect(aggregateProject).not.toHaveBeenCalled();
    });

    it.each<[string, GraphEvaluation]>([
      ["a stale evaluation", STALE],
      ["an invalid config", INVALID],
      [
        "a new analysis",
        { status: "current", analysis: OTHER_POLICIES_ANALYSIS },
      ],
    ])("should stay as the user chose with %s", (_case, evaluation) => {
      // Arrange
      const { result, actions, receive } = renderAnimated();
      actions.setAnimations("on");
      const { content, isStale } = result.current;

      // Act
      receive(evaluation);

      // Assert
      expect(result.current).not.toMatchObject({ content, isStale });
      expect(result.current.animations).toBe("on");
    });
  });

  describe("opening", () => {
    const FILE: GraphTarget = { kind: "file", path: "src/app/index.ts" };
    const DEPENDENCY: GraphTarget = {
      kind: "dependency",
      ref: SMALL_ANALYSIS.dependencies[0].ref,
    };

    /**
     * Renders what a session gives to open a target, with a host that can change its callback.
     * @param onOpen The callback of the host.
     * @returns What the session gave in each render, and the function that passes another callback.
     */
    function renderOpening(onOpen: GraphProps["onOpen"]): {
      results: (OpenTarget | undefined)[];
      pass: (next: GraphProps["onOpen"]) => void;
    } {
      const results: (OpenTarget | undefined)[] = [];

      /**
       * Reads how to open a target, and remembers it.
       * @returns Nothing to render.
       */
      function OpeningProbe(): null {
        results.push(useOpenTarget());
        return null;
      }

      const probe = <OpeningProbe />;
      const { rerender } = render(
        <SessionProvider evaluation={SMALL_EVALUATION} onOpen={onOpen}>
          {probe}
        </SessionProvider>
      );

      return {
        results,
        pass: (next) =>
          rerender(
            <SessionProvider evaluation={SMALL_EVALUATION} onOpen={next}>
              {probe}
            </SessionProvider>
          ),
      };
    }

    it("should ask the host to open a file or a dependency", () => {
      // Arrange
      const onOpen: jest.Mock<void, [GraphTarget]> = jest.fn();
      const { results } = renderOpening(onOpen);

      // Act
      results[0]?.(FILE);
      results[0]?.(DEPENDENCY);

      // Assert
      expect(onOpen.mock.calls).toEqual([[FILE], [DEPENDENCY]]);
    });

    it("should say that nothing can be opened when the host opens nothing", () => {
      // Act
      const { results } = renderOpening(undefined);

      // Assert
      expect(results).toEqual([undefined]);
    });

    it("should call the last callback of the host with the same function, and render nothing again", () => {
      // Arrange
      const first: jest.Mock<void, [GraphTarget]> = jest.fn();
      const last: jest.Mock<void, [GraphTarget]> = jest.fn();
      const { results, pass } = renderOpening(first);
      pass(last);

      // Act
      results[0]?.(FILE);

      // Assert
      expect(results).toHaveLength(1);
      expect(first).not.toHaveBeenCalled();
      expect(last).toHaveBeenCalledTimes(1);
    });

    it("should open nothing once the host has no callback", () => {
      // Arrange
      const onOpen: jest.Mock<void, [GraphTarget]> = jest.fn();
      const { results, pass } = renderOpening(onOpen);
      pass(undefined);

      // Act
      results[0]?.(FILE);

      // Assert
      expect(results).toEqual([expect.any(Function), undefined]);
      expect(onOpen).not.toHaveBeenCalled();
    });
  });

  describe("the selection", () => {
    it("should resolve what is selected in the graph", () => {
      // Arrange
      const { result, actions } = renderShown();

      // Act
      actions.select({ kind: "node", id: COMPONENT_ID });

      // Assert
      expect(result.current.content).toHaveProperty(
        "selection.node.id",
        COMPONENT_ID
      );
    });

    it("should select nothing when it is asked to", () => {
      // Arrange
      const { result, actions } = renderShown();
      actions.select({ kind: "node", id: COMPONENT_ID });

      // Act
      actions.select(null);

      // Assert
      expect(result.current.content).toHaveProperty("selection", null);
    });

    it("should come back when the graph has the node again", () => {
      // Arrange
      const { result, actions } = renderShown();
      actions.select({ kind: "node", id: COMPONENT_ID });
      actions.changeOptions((options) =>
        setGroupBy(options, { kind: "element" })
      );

      // Act
      actions.changeOptions((options) =>
        setGroupBy(options, { kind: "element-type" })
      );

      // Assert
      expect(result.current.content).toHaveProperty(
        "selection.node.id",
        COMPONENT_ID
      );
    });

    it("should mean that nothing is selected when its id leaves the graph", () => {
      // Arrange
      const { result, actions } = renderShown();
      actions.select({ kind: "node", id: COMPONENT_ID });

      // Act
      actions.changeOptions((options) =>
        setGroupBy(options, { kind: "element" })
      );

      // Assert
      expect(getNodeIds(result.current.content)).not.toContain(COMPONENT_ID);
      expect(result.current.content).toHaveProperty("selection", null);
    });
  });
});
