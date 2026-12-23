import type { ElkNode } from "elkjs";

import type { EngineAnswer, EngineRequest } from "./layoutWorker.types";

/** The room that the placement leaves around the nodes of a level and between them. */
const GAP = 20;

/** The workers that were created and not terminated. */
const liveWorkers = new Set<StandInWorker>();

/** The answers that wait while the layouts are held, in the order they were asked for, or `undefined` while they are not held. */
let heldAnswers: (() => void)[] | undefined;

/** The errors of the engine for the next answers, one for each. */
let engineErrors: Error[] = [];

/** How many of the next workers will not load their script. */
let brokenScripts = 0;

/** How many layouts the workers were asked for. */
let layoutCount = 0;

/**
 * Places a node and what it contains, with no engine: the nodes of each level go in one row, from left to right in their order, with the same room around them and between them. It reads no option, such as the least size of a node with children.
 * @param node The node. The one of a graph is the whole drawing.
 * @param x Where it goes, from the left of the node that contains it.
 * @param y Where it goes, from the top of the node that contains it.
 * @returns The node with its position and its size, a new object.
 */
function place(node: ElkNode, x: number, y: number): ElkNode {
  if (node.children === undefined) {
    return { ...node, x, y };
  }

  let width = GAP;
  let height = 0;
  const children = node.children.map((child) => {
    const placed = place(child, width, GAP);

    width += (placed.width ?? 0) + GAP;
    height = Math.max(height, placed.height ?? 0);
    return placed;
  });

  return { ...node, children, x, y, width, height: height + 2 * GAP };
}

/** A worker that answers as the layout engine does, in the thread of the tests and without the engine. */
class StandInWorker {
  onmessage: ((event: MessageEvent<EngineAnswer>) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onmessageerror: ((event: MessageEvent) => void) | null = null;

  /** Whether its script loads. A worker with no script answers nothing. */
  private readonly hasScript: boolean = brokenScripts === 0;

  /** Creates the worker. */
  constructor() {
    liveWorkers.add(this);
    if (!this.hasScript) {
      brokenScripts -= 1;
    }
  }

  /**
   * Answers a message of the page, at once unless the layouts are held.
   * @param request The message.
   */
  postMessage(request: EngineRequest): void {
    if (request.cmd === "register") {
      // The engine sends this message first, and once
      if (this.hasScript) {
        this.answer(() => ({ id: request.id }));
      } else {
        // Later, as in a browser, when the page has set its handlers. In a promise and not in a timer, so that it needs no advance of the fake timers of Jest
        void Promise.resolve().then(() => this.failScript());
      }
      return;
    }

    const { id, graph } = request;
    const answerLayout = (): void =>
      this.answer(() => {
        const error = engineErrors.shift();

        return error === undefined
          ? { id, data: place(graph, 0, 0) }
          : { id, error };
      });

    layoutCount += 1;
    if (heldAnswers === undefined) {
      answerLayout();
    } else {
      heldAnswers.push(answerLayout);
    }
  }

  /** Stops the worker: it answers nothing afterwards. */
  terminate(): void {
    liveWorkers.delete(this);
  }

  /** Tells the page that the script did not load, unless the worker was terminated. The event has no message, as the one of a browser. */
  private failScript(): void {
    if (liveWorkers.has(this)) {
      this.onerror?.(new Event("error"));
    }
  }

  /**
   * Sends an answer to the page, unless the worker was terminated or its script did not load.
   * @param getAnswer Gives the answer. It is called only when there is somebody to answer to.
   */
  private answer(getAnswer: () => EngineAnswer): void {
    if (liveWorkers.has(this) && this.hasScript) {
      this.onmessage?.(new MessageEvent("message", { data: getAnswer() }));
    }
  }
}

/**
 * Gives the window a `Worker` that stands in for the one of the layout engine, whatever script it is created with, since jsdom has none. `jest.setup.cjs` installs it for every spec, so a spec that draws a graph imports only the functions that change what the worker does:
 *
 * - By default, it answers each layout before `postMessage` returns, with a placement that is always the same for the same graph: the nodes of each level in one row, in their order. It shows that the drawing uses the boxes that it is given, and not that the boxes are good, which only the engine can.
 * - `holdLayouts` and `releaseLayouts` let a spec see what is on screen while a layout runs.
 * - `failNextLayout` and `failNextLayoutScript` make one layout end badly, and the one after it end well, so that a spec can try again.
 * - `countLayouts` tells whether a change asked for another layout, and `countLayoutWorkers` whether one is still running.
 *
 * The API of the engine passes each answer on in a timer of 0 ms, so the page never has the boxes when `render` returns. A spec waits for them with `waitFor`, or with `await act(() => jest.advanceTimersByTimeAsync(0))` under the fake timers of Jest, which the time limit of a layout needs too. `resetLayoutWorkers` undoes everything, before each test.
 */
export function installLayoutWorker(): void {
  globalThis.Worker = StandInWorker as unknown as typeof Worker;
}

/** Holds the answer of every layout asked for from now on, as an engine that takes long. {@link releaseLayouts} sends them. */
export function holdLayouts(): void {
  heldAnswers ??= [];
}

/** Sends the answers that wait, in the order they were asked for, to the workers that are not terminated, and stops holding the next ones. */
export function releaseLayouts(): void {
  const answers = heldAnswers ?? [];

  heldAnswers = undefined;
  answers.forEach((answer) => answer());
}

/**
 * Makes the next layout that is answered end with an error of the engine. With the layouts held, it is the first one that {@link releaseLayouts} answers. Each call adds one.
 * @param message What the error says.
 */
export function failNextLayout(message = "The engine failed"): void {
  engineErrors.push(new Error(message));
}

/** Makes the script of the next worker not load, as when the network fails: the worker reports an error with no message and answers nothing, also with the layouts held. Each call adds one. */
export function failNextLayoutScript(): void {
  brokenScripts += 1;
}

/**
 * Counts the layouts that the workers were asked for since the test started, answered or not.
 * @returns How many.
 */
export function countLayouts(): number {
  return layoutCount;
}

/**
 * Counts the workers that were created since the test started and not terminated.
 * @returns How many.
 */
export function countLayoutWorkers(): number {
  return liveWorkers.size;
}

/** Forgets the workers, the answers that wait, the failures and the counts, so that each test starts with workers that answer at once. A worker that an earlier test left alive answers nothing more. */
export function resetLayoutWorkers(): void {
  liveWorkers.clear();
  heldAnswers = undefined;
  engineErrors = [];
  brokenScripts = 0;
  layoutCount = 0;
}
