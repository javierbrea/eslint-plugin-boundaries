import ELK from "elkjs/lib/elk-api.js";

import { readBoxes, toElkGraph } from "./elkGraph";
import { LAYOUT_TIME_LIMIT } from "./layout.constants";
import type {
  Layout,
  LayoutGraph,
  LayoutOptions,
  LayoutResult,
} from "./layout.types";
import { spawnLayoutWorker } from "./spawnLayoutWorker";

/** What a failure says when the browser gives no message, as when the script of the worker does not load. */
const UNKNOWN_FAILURE = "The worker of the layout failed or did not load";

/** What a failure says when the page cannot read the answer of the worker. */
const UNREADABLE_ANSWER = "The answer of the layout could not be read";

/**
 * Lays a graph out in a worker of its own, which ends with the layout. The engine only listens to the answers of its worker, and its promise stays pending when the script does not load or the worker is stopped, so the end of the layout is decided here: the first of an answer, a failure, the time limit and a cancel is the result, and what comes later changes nothing. A graph with no nodes is done with no boxes and no worker.
 * @param graph The graph.
 * @param options What to change.
 * @param options.timeLimit Milliseconds that it may take.
 * @returns The layout that started, with its result and the way to stop it.
 */
export function startLayout(
  graph: LayoutGraph,
  { timeLimit = LAYOUT_TIME_LIMIT }: LayoutOptions = {}
): Layout {
  let worker: Worker | undefined;
  let limit: ReturnType<typeof setTimeout> | undefined;
  let settle!: (outcome: LayoutResult) => void;
  const result = new Promise<LayoutResult>((resolve) => {
    settle = resolve;
  });

  /**
   * Ends the layout and its worker. Only the first call counts, because a promise keeps its first value.
   * @param outcome How it ends.
   */
  function end(outcome: LayoutResult): void {
    clearTimeout(limit);
    worker?.terminate();
    worker = undefined;
    settle(outcome);
  }

  /**
   * Ends the layout with what a call threw or the engine answered.
   * @param error The error.
   */
  function endWithError(error: unknown): void {
    end({ status: "failed", message: String(error) });
  }

  if (graph.nodes.length === 0) {
    end({ status: "done", boxes: new Map() });
  } else {
    // Creating the worker can throw: Chromium does it for a script of another origin, and inside a sandboxed iframe
    try {
      const elkGraph = toElkGraph(graph);
      const created = spawnLayoutWorker();

      worker = created;
      // The error is not cancelled, so that the developer tools also report it, with its file and its line
      created.onerror = ({ message }) =>
        end({ status: "failed", message: message || UNKNOWN_FAILURE });
      created.onmessageerror = () =>
        end({ status: "failed", message: UNREADABLE_ANSWER });
      limit = setTimeout(() => end({ status: "timed-out" }), timeLimit);
      new ELK({ workerFactory: () => created })
        .layout(elkGraph)
        .then((placed) => end({ status: "done", boxes: readBoxes(placed) }))
        .catch(endWithError);
    } catch (error) {
      endWithError(error);
    }
  }

  return { result, cancel: () => end({ status: "cancelled" }) };
}
