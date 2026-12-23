import { LAYOUT_WORKER_NAME } from "./layout.constants";

/**
 * Creates a worker that runs the layout engine. The bundler of each host finds the script of the worker through this expression, which must stay as written: next to `dist/index.js` in the build of the package, where tsup writes `elk.worker.js`, and next to this file in `src/`, where Vite takes the `.ts` file for the `.js` one.
 * @returns The worker.
 */
export function spawnLayoutWorker(): Worker {
  return new Worker(new URL("./elk.worker.js", import.meta.url), {
    type: "module",
    name: LAYOUT_WORKER_NAME,
  });
}
