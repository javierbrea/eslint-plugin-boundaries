/** Milliseconds that a layout may take, from the request to its result, before it is stopped, so that a graph that is too much for the engine does not keep a core busy for as long as the page is open. */
export const LAYOUT_TIME_LIMIT = 20_000;

/** The name of the worker that lays a graph out, which the developer tools of the browser show for its thread. The call that creates the worker takes it from here and never as a literal: Rspack names the chunk of the script after a literal, and writes that name in the runtime chunk, which every page of the website loads, also those with no graph. */
export const LAYOUT_WORKER_NAME = "architecture-graph-layout";
