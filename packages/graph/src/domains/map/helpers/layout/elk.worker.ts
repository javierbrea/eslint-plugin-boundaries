// The script of the worker that lays a graph out: the engine, which answers the messages of its worker as soon as it loads. Only `spawnLayoutWorker` names this file, through its URL, so that the engine, of 1.6 MB, loads in the worker and never in the page
import "elkjs/lib/elk-worker.min.js";
