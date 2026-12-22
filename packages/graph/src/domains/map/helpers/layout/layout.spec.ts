import {
  countLayoutWorkers,
  countLayouts,
  failNextLayout,
  failNextLayoutScript,
  holdLayouts,
  releaseLayouts,
} from "@/shared/testing/layoutWorker";

import { startLayout } from "./layout";
import { LAYOUT_TIME_LIMIT } from "./layout.constants";
import { createEdge, createNode } from "./layout.mock";
import type { Layout, LayoutGraph, LayoutResult } from "./layout.types";

const GRAPH: LayoutGraph = {
  nodes: [createNode("app"), createNode("modules"), createNode("a", "modules")],
  edges: [createEdge("app", "a")],
};

/** What the stand-in of the worker answers for {@link GRAPH} */
const DONE: LayoutResult = {
  status: "done",
  boxes: new Map([
    ["app", { x: 20, y: 20, width: 60, height: 40 }],
    ["modules", { x: 100, y: 20, width: 100, height: 80 }],
    ["a", { x: 120, y: 40, width: 60, height: 40 }],
  ]),
};

/** What a worker that does not say what went wrong fails with */
const FAILED: LayoutResult = {
  status: "failed",
  message: "The worker of the layout failed or did not load",
};

/** A way in which a layout ends: its name, the result, and what makes it end so once it has started with the answers held */
type LayoutEnd = [string, LayoutResult, (layout: Layout) => unknown];

describe("startLayout", () => {
  let installed: typeof Worker;
  /** The workers that the layouts created, in order */
  let workers: Worker[];
  /** Called each time that one of them is terminated */
  let onTerminate: jest.Mock<void, []>;

  beforeEach(() => {
    jest.useFakeTimers();
    workers = [];
    onTerminate = jest.fn();
    installed = globalThis.Worker;
    globalThis.Worker = class extends installed {
      constructor(...args: ConstructorParameters<typeof Worker>) {
        super(...args);
        workers.push(this);
      }

      terminate(): void {
        super.terminate();
        onTerminate();
      }
    };
  });

  afterEach(() => {
    globalThis.Worker = installed;
    jest.useRealTimers();
  });

  /**
   * Lets some time go by.
   * @param time How much, in milliseconds. By default, only what the engine takes to pass an answer on.
   */
  async function wait(time = 0): Promise<void> {
    await jest.advanceTimersByTimeAsync(time);
  }

  /**
   * Looks at the result of a layout without waiting for it.
   * @param layout The layout.
   * @param layout.result Its result.
   * @returns The result, or `pending`.
   */
  function peek({ result }: Layout): Promise<LayoutResult | "pending"> {
    return Promise.race([result, wait().then(() => "pending" as const)]);
  }

  const ENDS: LayoutEnd[] = [
    ["is done", DONE, releaseLayouts],
    ["is cancelled", { status: "cancelled" }, (layout) => layout.cancel()],
    [
      "takes longer than the time limit",
      { status: "timed-out" },
      () => wait(LAYOUT_TIME_LIMIT),
    ],
    [
      "gets an error of the engine",
      { status: "failed", message: "Error: Too many layers" },
      () => {
        failNextLayout("Too many layers");
        releaseLayouts();
      },
    ],
    [
      "gets an error of the worker with no message",
      FAILED,
      () => workers[0].onerror?.(new Event("error") as ErrorEvent),
    ],
    [
      "gets an error of the worker with a message",
      { status: "failed", message: "Uncaught RangeError" },
      () =>
        workers[0].onerror?.(
          new ErrorEvent("error", { message: "Uncaught RangeError" })
        ),
    ],
    [
      "gets an answer that cannot be read",
      {
        status: "failed",
        message: "The answer of the layout could not be read",
      },
      () => workers[0].onmessageerror?.(new MessageEvent("messageerror")),
    ],
  ];

  describe("when the engine answers", () => {
    it("should give the box of every node in the whole drawing", async () => {
      // Act
      const layout = startLayout(GRAPH);

      await wait();

      // Assert
      await expect(layout.result).resolves.toStrictEqual(DONE);
    });

    it("should not end before the answer", async () => {
      // Arrange
      holdLayouts();

      // Act
      const layout = startLayout(GRAPH);

      // Assert
      await expect(peek(layout)).resolves.toBe("pending");
      expect(countLayoutWorkers()).toBe(1);
      expect(onTerminate).not.toHaveBeenCalled();
    });

    it("should ask a worker of its own for each layout", async () => {
      // Arrange
      holdLayouts();
      const first = startLayout(GRAPH);
      const second = startLayout({ nodes: [createNode("b")], edges: [] });

      // Act
      first.cancel();
      releaseLayouts();
      await wait();

      // Assert
      expect(workers).toHaveLength(2);
      expect(countLayouts()).toBe(2);
      await expect(first.result).resolves.toStrictEqual({
        status: "cancelled",
      });
      await expect(second.result).resolves.toStrictEqual({
        status: "done",
        boxes: new Map([["b", { x: 20, y: 20, width: 60, height: 40 }]]),
      });
    });
  });

  describe("when the graph has no nodes", () => {
    it("should be done with no boxes and no worker, also after a cancel", async () => {
      // Act
      const layout = startLayout({ nodes: [], edges: [] });

      layout.cancel();

      // Assert
      await expect(layout.result).resolves.toStrictEqual({
        status: "done",
        boxes: new Map(),
      });
      expect(workers).toHaveLength(0);
      expect(jest.getTimerCount()).toBe(0);
    });
  });

  describe.each(ENDS)("when the layout %s", (_case, expected, finish) => {
    it("should end so, and end its worker and its time limit", async () => {
      // Arrange
      holdLayouts();
      const layout = startLayout(GRAPH);

      // Act
      await finish(layout);
      await wait();

      // Assert
      await expect(layout.result).resolves.toStrictEqual(expected);
      expect(workers).toHaveLength(1);
      expect(onTerminate).toHaveBeenCalledTimes(1);
      expect(countLayoutWorkers()).toBe(0);
      expect(jest.getTimerCount()).toBe(0);
    });

    it.each(ENDS)(
      "should change nothing when it later %s",
      async (_laterCase, _later, finishLater) => {
        // Arrange
        holdLayouts();
        const layout = startLayout(GRAPH);

        await finish(layout);
        await wait();

        // Act
        await finishLater(layout);
        await wait();

        // Assert
        await expect(layout.result).resolves.toStrictEqual(expected);
        expect(onTerminate).toHaveBeenCalledTimes(1);
      }
    );
  });

  describe("when it is cancelled as the answer arrives", () => {
    it("should be cancelled", async () => {
      // Arrange
      const layout = startLayout(GRAPH);

      // Act: the worker has answered, and the engine has not passed the answer on
      layout.cancel();
      await wait();

      // Assert
      expect(countLayouts()).toBe(1);
      await expect(layout.result).resolves.toStrictEqual({
        status: "cancelled",
      });
    });
  });

  describe("when the script of the worker does not load", () => {
    it("should fail and end the worker", async () => {
      // Arrange
      failNextLayoutScript();

      // Act
      const { result } = startLayout(GRAPH);

      // Assert
      await expect(result).resolves.toStrictEqual(FAILED);
      expect(onTerminate).toHaveBeenCalledTimes(1);
      expect(jest.getTimerCount()).toBe(0);
    });
  });

  describe("time limit", () => {
    it("should be of 20 seconds", async () => {
      // Arrange
      holdLayouts();
      const layout = startLayout(GRAPH);

      // Act
      await wait(19_999);
      const before = await peek(layout);

      await wait(1);

      // Assert
      expect(before).toBe("pending");
      await expect(peek(layout)).resolves.toStrictEqual({
        status: "timed-out",
      });
    });

    it("should be the one of the options", async () => {
      // Arrange
      holdLayouts();
      const layout = startLayout(GRAPH, { timeLimit: 50 });

      // Act
      await wait(49);
      const before = await peek(layout);

      await wait(1);

      // Assert
      expect(before).toBe("pending");
      await expect(peek(layout)).resolves.toStrictEqual({
        status: "timed-out",
      });
    });
  });

  describe("when the layout cannot start", () => {
    it("should fail with the reason when the browser does not create the worker", async () => {
      // Arrange
      globalThis.Worker = class {
        constructor() {
          throw new DOMException("Not from this origin", "SecurityError");
        }
      } as unknown as typeof Worker;

      // Act
      const { result } = startLayout(GRAPH);

      // Assert
      await expect(result).resolves.toStrictEqual({
        status: "failed",
        message: "SecurityError: Not from this origin",
      });
      expect(jest.getTimerCount()).toBe(0);
    });

    it("should fail, with no worker, when a node comes before its parent", async () => {
      // Act
      const { result } = startLayout({
        nodes: [createNode("a", "modules"), createNode("modules")],
        edges: [],
      });

      // Assert
      await expect(result).resolves.toStrictEqual({
        status: "failed",
        message: "Error: The node a does not come after its parent",
      });
      expect(workers).toHaveLength(0);
    });
  });
});
