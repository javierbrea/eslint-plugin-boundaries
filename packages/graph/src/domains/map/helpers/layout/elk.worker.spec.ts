/**
 * The engine answers the messages of a worker only where there is no `document`, as in a real one.
 * @jest-environment node
 */
import type { ElkNode } from "elkjs";

import { toElkGraph } from "./elkGraph";
import { createEdge, createNode } from "./layout.mock";
import { spawnLayoutWorker } from "./spawnLayoutWorker";

/** The side of a worker that its script sees as `self` */
type WorkerScope = {
  onmessage: ((event: { readonly data: unknown }) => void) | null;
  postMessage: jest.Mock<void, [{ id: number; data?: ElkNode }]>;
};

describe("elk.worker", () => {
  let installed: typeof Worker;
  let scope: WorkerScope;
  let script: Promise<unknown>;

  beforeEach(() => {
    installed = globalThis.Worker;
    scope = { onmessage: null, postMessage: jest.fn() };
    Object.assign(globalThis, {
      self: scope,
      // It loads the script that its URL names, where Vite takes the `.ts` file for the `.js` one
      Worker: class {
        constructor({ pathname }: URL) {
          script = import(decodeURI(pathname).replace(/\.js$/, ".ts"));
        }
      },
    });
  });

  afterEach(() => {
    globalThis.Worker = installed;
    Reflect.deleteProperty(globalThis, "self");
  });

  describe("when the script that the factory names loads", () => {
    it("should lay out with the engine the graphs that the page sends", async () => {
      // Arrange
      spawnLayoutWorker();
      await script;

      // Act
      scope.onmessage?.({
        data: { id: 0, cmd: "register", algorithms: ["layered"] },
      });
      scope.onmessage?.({
        data: {
          id: 1,
          cmd: "layout",
          graph: toElkGraph({
            nodes: [createNode("app"), createNode("modules")],
            edges: [createEdge("app", "modules")],
          }),
        },
      });

      // Assert
      const answers = scope.postMessage.mock.calls.map(([answer]) => answer);

      expect(answers).toMatchObject([
        { id: 0 },
        {
          id: 1,
          data: {
            children: [
              { id: "app", x: expect.any(Number), y: expect.any(Number) },
              { id: "modules", x: expect.any(Number), y: expect.any(Number) },
            ],
          },
        },
      ]);
    });
  });
});
