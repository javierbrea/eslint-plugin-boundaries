import type { ElkNode } from "elkjs";

import {
  countLayoutWorkers,
  countLayouts,
  failNextLayout,
  failNextLayoutScript,
  holdLayouts,
  releaseLayouts,
  resetLayoutWorkers,
} from "./layoutWorker";
import type { EngineAnswer } from "./layoutWorker.types";

const GRAPH: ElkNode = {
  id: "root",
  children: [
    { id: "app", width: 60, height: 40 },
    {
      id: "modules",
      children: [
        { id: "auth", width: 60, height: 40 },
        { id: "cart", width: 30, height: 70 },
      ],
      edges: [{ id: "e", sources: ["auth"], targets: ["cart"] }],
    },
  ],
};

/** {@link GRAPH} with the row of `modules` inside the one of the drawing */
const PLACED: ElkNode = {
  id: "root",
  x: 0,
  y: 0,
  width: 270,
  height: 150,
  children: [
    { id: "app", x: 20, y: 20, width: 60, height: 40 },
    {
      id: "modules",
      x: 100,
      y: 20,
      width: 150,
      height: 110,
      children: [
        { id: "auth", x: 20, y: 20, width: 60, height: 40 },
        { id: "cart", x: 100, y: 20, width: 30, height: 70 },
      ],
      edges: [{ id: "e", sources: ["auth"], targets: ["cart"] }],
    },
  ],
};

/** A worker that a test created, with what it sent to the page */
type Listened = {
  readonly worker: Worker;
  readonly onAnswer: jest.Mock<void, [EngineAnswer]>;
  readonly onError: jest.Mock<void, [Event]>;
};

/**
 * Creates a worker as the page does, with the first message of the engine sent.
 * @returns The worker and what it sends.
 */
function createWorker(): Listened {
  const worker = new Worker("elk.worker.js");
  const onAnswer = jest.fn<void, [EngineAnswer]>();
  const onError = jest.fn<void, [Event]>();

  worker.postMessage({ id: 0, cmd: "register" });
  worker.onmessage = ({ data }: MessageEvent<EngineAnswer>) => onAnswer(data);
  worker.onerror = onError;
  return { worker, onAnswer, onError };
}

/**
 * Asks a worker for a layout.
 * @param listened The worker with what listens to it.
 * @param listened.worker The worker.
 * @param id The id of the message.
 */
function askLayout({ worker }: Listened, id = 1): void {
  worker.postMessage({ id, cmd: "layout", graph: GRAPH });
}

describe("LayoutWorker", () => {
  describe("by default", () => {
    it("should answer each message at once, with the nodes of each level in a row", () => {
      // Arrange
      const listened = createWorker();

      // Act
      listened.worker.postMessage({ id: 7, cmd: "register" });
      askLayout(listened, 8);

      // Assert
      expect(listened.onAnswer.mock.calls).toStrictEqual([
        [{ id: 7 }],
        [{ id: 8, data: PLACED }],
      ]);
    });

    it("should count the layouts, and the workers that nobody terminated", () => {
      // Arrange
      const first = createWorker();
      const second = createWorker();

      askLayout(first);
      askLayout(second);
      askLayout(second);

      // Act
      first.worker.terminate();

      // Assert
      expect(countLayouts()).toBe(3);
      expect(countLayoutWorkers()).toBe(1);
    });

    it("should answer nothing once it is terminated", () => {
      // Arrange
      const listened = createWorker();

      // Act
      listened.worker.terminate();
      askLayout(listened);

      // Assert
      expect(listened.onAnswer).not.toHaveBeenCalled();
    });
  });

  describe("holdLayouts and releaseLayouts", () => {
    it("should keep the answers until they are released, and then answer at once again", () => {
      // Arrange
      const listened = createWorker();

      holdLayouts();
      askLayout(listened, 1);
      // A second call drops no answer that waits
      holdLayouts();
      askLayout(listened, 2);
      const before = listened.onAnswer.mock.calls.length;

      // Act
      releaseLayouts();
      askLayout(listened, 3);

      // Assert
      expect(before).toBe(0);
      expect(countLayouts()).toBe(3);
      expect(listened.onAnswer.mock.calls.map(([{ id }]) => id)).toStrictEqual([
        1, 2, 3,
      ]);
    });

    it("should release nothing when nothing is held", () => {
      // Arrange
      const listened = createWorker();

      // Act
      releaseLayouts();

      // Assert
      expect(listened.onAnswer).not.toHaveBeenCalled();
    });
  });

  describe("failNextLayout", () => {
    it("should answer one layout with an error, and the next one well", () => {
      // Arrange
      const listened = createWorker();

      failNextLayout("Too many layers");

      // Act
      askLayout(listened, 1);
      askLayout(listened, 2);

      // Assert
      expect(listened.onAnswer.mock.calls).toStrictEqual([
        [{ id: 1, error: new Error("Too many layers") }],
        [{ id: 2, data: PLACED }],
      ]);
    });

    it("should keep the error for a worker that is alive when the answers are released", () => {
      // Arrange
      const terminated = createWorker();
      const alive = createWorker();

      failNextLayout();
      holdLayouts();
      askLayout(terminated);
      askLayout(alive);
      terminated.worker.terminate();

      // Act
      releaseLayouts();

      // Assert
      expect(terminated.onAnswer).not.toHaveBeenCalled();
      expect(alive.onAnswer.mock.calls).toStrictEqual([
        [{ id: 1, error: new Error("The engine failed") }],
      ]);
    });
  });

  describe("failNextLayoutScript", () => {
    it("should report an error with no message, answer nothing, and let the next worker load", async () => {
      // Arrange
      failNextLayoutScript();
      const broken = createWorker();
      const next = createWorker();

      // Act
      askLayout(broken);
      askLayout(next);
      await Promise.resolve();

      // Assert
      const errors = broken.onError.mock.calls.map(([error]) => [
        error.type,
        "message" in error,
      ]);

      expect(errors).toStrictEqual([["error", false]]);
      expect(broken.onAnswer).not.toHaveBeenCalled();
      expect(next.onError).not.toHaveBeenCalled();
      expect(next.onAnswer).toHaveBeenCalledTimes(1);
    });

    it("should report nothing when the worker is terminated before", async () => {
      // Arrange
      failNextLayoutScript();
      const broken = createWorker();

      // Act
      broken.worker.terminate();
      await Promise.resolve();

      // Assert
      expect(broken.onError).not.toHaveBeenCalled();
    });
  });

  describe("resetLayoutWorkers", () => {
    it("should forget the workers, the answers that wait, the failures and the counts", () => {
      // Arrange
      const left = createWorker();

      holdLayouts();
      askLayout(left);
      failNextLayout();
      failNextLayoutScript();

      // Act
      resetLayoutWorkers();
      const counts = [countLayouts(), countLayoutWorkers()];
      const next = createWorker();

      askLayout(next);
      releaseLayouts();

      // Assert
      expect(counts).toStrictEqual([0, 0]);
      expect(left.onAnswer).not.toHaveBeenCalled();
      expect(next.onAnswer.mock.calls).toStrictEqual([
        [{ id: 1, data: PLACED }],
      ]);
    });
  });
});
