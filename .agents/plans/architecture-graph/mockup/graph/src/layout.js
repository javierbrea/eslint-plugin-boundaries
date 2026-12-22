// Layered layout with ELK in a web worker, one level at a time: each expanded group is laid out on its own, and the level that contains it sees it as one box. So expanding a type keeps the shape of the rest of the Map
// eslint-disable-next-line import/no-unresolved, import/extensions -- build.mjs takes it from the folder of its argument, and its exports need the extension
import ELK from "elkjs/lib/elk-api.js";

const OPTIONS = {
  "elk.algorithm": "layered",
  "elk.aspectRatio": "1.6",
  "elk.edgeRouting": "POLYLINE",
  "elk.layered.spacing.nodeNodeBetweenLayers": "52",
  "elk.spacing.nodeNode": "28",
  // The Map draws its own curves, so ELK reserves almost no room for the routes of the edges
  "elk.spacing.edgeEdge": "1",
  "elk.spacing.edgeNode": "4",
  "elk.layered.spacing.edgeEdgeBetweenLayers": "1",
  "elk.layered.spacing.edgeNodeBetweenLayers": "4",
};

export function startLayout(nodes, edges, sizes, direction) {
  const options = { ...OPTIONS, "elk.direction": direction };
  const parents = new Map(nodes.map((node) => [node.id, node.parent]));
  const items = new Map(
    nodes.map((node) => [
      node.id,
      node.expanded
        ? {
            id: node.id,
            children: [],
            edges: [],
            layoutOptions: {
              ...options,
              "elk.padding": "[top=44,left=20,bottom=18,right=20]",
            },
          }
        : { id: node.id, ...sizes.get(node.id) },
    ])
  );
  const root = { id: "root", children: [], edges: [], layoutOptions: options };
  for (const node of nodes)
    (node.parent === null ? root : items.get(node.parent)).children.push(
      items.get(node.id)
    );

  const pathOf = (id) => {
    const path = [];
    for (
      let current = id;
      current !== null && current !== undefined;
      current = parents.get(current)
    )
      path.unshift(current);
    return path;
  };
  const seen = new Set();
  for (const edge of edges) {
    const from = pathOf(edge.from);
    const to = pathOf(edge.to);
    let level = 0;
    while (from[level] === to[level]) level += 1;
    const id = `${from[level]}|${to[level]}`;
    if (seen.has(id)) continue;
    seen.add(id);
    (level === 0 ? root : items.get(from[level - 1])).edges.push({
      id,
      sources: [from[level]],
      targets: [to[level]],
    });
  }

  // eslint-disable-next-line no-undef -- It runs in the browser
  const elk = new ELK({ workerFactory: () => new Worker("elk-worker.min.js") });
  const result = elk.layout(root).then((done) => {
    const boxes = new Map();
    const read = (item, x, y) => {
      for (const child of item.children ?? []) {
        const box = {
          x: x + child.x,
          y: y + child.y,
          width: child.width,
          height: child.height,
        };
        boxes.set(child.id, box);
        read(child, box.x, box.y);
      }
    };
    read(done, 0, 0);
    elk.terminateWorker();
    return boxes;
  });
  return { result, cancel: () => elk.terminateWorker() };
}
