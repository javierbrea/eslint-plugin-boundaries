import type { ElkNode } from "elkjs";

/** A message that the page sends to the layout engine. */
export type EngineRequest = {
  /** Identifies the message among those of its worker; the answer has the same one. */
  readonly id: number;
} & (
  | {
      /** Loads the algorithms, which the engine does before its first layout. */
      readonly cmd: "register";
    }
  | {
      /** Lays a graph out. */
      readonly cmd: "layout";
      readonly graph: ElkNode;
    }
);

/** What the layout engine answers to a message. */
export type EngineAnswer = {
  /** The one of the message that it answers. */
  readonly id: number;
  /** The graph with the position and the size of each node, for a layout that ended. */
  readonly data?: ElkNode;
  /** What went wrong, for a layout that did not. */
  readonly error?: Error;
};
