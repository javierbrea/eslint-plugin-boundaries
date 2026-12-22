/** A node to place. */
export type LayoutNode = {
  /** Identifies the node among the others. */
  readonly id: string;
  /** Id of the node that contains it, `null` at the first level. */
  readonly parent: string | null;
  /** Its width. The one of a node with children comes from what it contains, and is at least this one. */
  readonly width: number;
  /** Its height. The one of a node with children comes from what it contains, and is at least this one. */
  readonly height: number;
};

/** An edge that the layout takes into account to place the nodes. The layout gives it no route. */
export type LayoutEdge = {
  /** Identifies the edge among the others. */
  readonly id: string;
  /** Id of the node it leaves. */
  readonly from: string;
  /** Id of the node it reaches. */
  readonly to: string;
};

/** What to lay out. */
export type LayoutGraph = {
  /** The nodes, each one before its children. They nest at any depth. */
  readonly nodes: readonly LayoutNode[];
  /** The edges. One that names a node that is not in `nodes` is left out: the nodes are placed as if it did not exist. */
  readonly edges: readonly LayoutEdge[];
};

/** Where a node goes. */
export type LayoutBox = {
  /** Distance from the left of the drawing, whatever node contains it. */
  readonly x: number;
  /** Distance from the top of the drawing, whatever node contains it. */
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

/** How a layout ends. */
export type LayoutResult =
  | {
      readonly status: "done";
      /** The box of every node, by its id. */
      readonly boxes: ReadonlyMap<string, LayoutBox>;
    }
  | {
      /** The caller cancelled it. */
      readonly status: "cancelled";
    }
  | {
      /** It took longer than its time limit. */
      readonly status: "timed-out";
    }
  | {
      /** The engine could not lay the graph out, its script did not load, or the worker could not be created. */
      readonly status: "failed";
      /** What went wrong, in the words of the engine or of the browser when they say it. It is for a developer, and not a text to show. */
      readonly message: string;
    };

/** What a layout can change. */
export type LayoutOptions = {
  /** Milliseconds that it may take, the load of the engine included. `LAYOUT_TIME_LIMIT` by default. */
  readonly timeLimit?: number;
};

/** A layout that started. */
export type Layout = {
  /** How it ends. It always settles, once, and never rejects. */
  readonly result: Promise<LayoutResult>;
  /** Stops it: `result` is `cancelled`. It does nothing when the layout has already ended. */
  readonly cancel: () => void;
};
