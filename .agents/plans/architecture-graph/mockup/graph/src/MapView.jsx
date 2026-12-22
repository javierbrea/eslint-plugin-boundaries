import { styled } from "@mui/material/styles";
import { BaseEdge, Controls, Handle, Panel, Position, ReactFlow, ReactFlowProvider, useReactFlow, useViewport } from "@xyflow/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { DIMMED, FOCUS_RING, Icon, Note, UNDIMMED } from "@boundaries/ui-kit";

import { startLayout } from "./layout.js";
import { count, describeNode, shortNameOf } from "./text.js";

const NOTICE_ABOVE = 1000;
const LABEL_HEIGHT = 20;
const LABEL_MAX = 24;
const TONES = { ok: "var(--jsb-ok)", bad: "var(--jsb-bad)", warn: "var(--jsb-warn)", faint: "var(--jsb-faint)" };

const toneOf = (edge) => {
  if (edge.verdicts.disallowed > 0) return "bad";
  if (edge.mutual) return "warn";
  return edge.verdicts.allowed > 0 ? "ok" : "faint";
};
const cut = (label) => (label.length > LABEL_MAX ? `${label.slice(0, LABEL_MAX - 1)}…` : label);

/** The area of a circle grows with its files, on one scale for the whole Map, so that a type and an element can be compared */
function getSizes(nodes) {
  const most = Math.max(1, ...nodes.filter((node) => !node.expanded).map((node) => node.files.length || node.childCount));
  return new Map(nodes.map((node) => {
    const weight = node.files.length || node.childCount;
    const diameter = Math.round(16 + 52 * Math.sqrt(weight / most));
    return [node.id, { diameter, width: Math.max(diameter, cut(shortNameOf(node)).length * 7.8 + 6), height: diameter + LABEL_HEIGHT }];
  }));
}

const Circle = styled("div")({
  position: "relative", width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", cursor: "pointer",
  "& .disc": { flex: "none", display: "grid", placeItems: "center", boxSizing: "border-box", borderRadius: "50%", background: "var(--jsb-accent)", color: "var(--jsb-accent-ink)" },
  "&[data-kind$='module'] .disc, &[data-kind$='modules'] .disc": { background: "var(--jsb-card)", border: "2px dashed var(--jsb-accent)", color: "var(--jsb-accent)" },
  "&[data-empty='true'] .disc": { background: "var(--jsb-faint)" },
  "& .anchor": { position: "relative", flex: "none", display: "grid" },
  "& .anchor button": { position: "absolute", right: 0, top: 0, translate: "45% -45%", width: 20, height: 20, transform: "scale(var(--label-scale))", background: "var(--jsb-card)", color: "var(--jsb-accent)", border: "1.5px solid var(--jsb-accent)", "&:hover": { background: "var(--jsb-accent)", color: "var(--jsb-accent-ink)" } },
  "&:hover .disc": { boxShadow: "0 0 0 5px var(--jsb-accent-soft)" },
  "& .name": { font: "500 13px/20px var(--jsb-font-mono)", color: "var(--jsb-ink)", whiteSpace: "nowrap", transform: "scale(var(--label-scale))", transformOrigin: "50% 0", textShadow: "0 0 3px var(--jsb-card), 0 0 3px var(--jsb-card), 0 0 3px var(--jsb-card)" },
});
const Group = styled("div")({
  width: "100%", height: "100%", boxSizing: "border-box", padding: "8px 10px",
  border: "1px solid var(--jsb-line-strong)", borderRadius: "var(--jsb-radius-xl)", background: "color-mix(in srgb, var(--jsb-accent-soft) 55%, transparent)",
  // Only the head takes the pointer, so that the edges below the group can be selected
  pointerEvents: "none", "& header": { display: "inline-flex", alignItems: "center", gap: 6, padding: "0 8px 0 2px", borderRadius: 6, background: "var(--jsb-card)", color: "var(--jsb-accent)", pointerEvents: "auto", cursor: "pointer", transform: "scale(var(--label-scale))", transformOrigin: "0 0" },
  "& b": { font: "500 14px/24px var(--jsb-font-mono)", color: "var(--jsb-ink)", whiteSpace: "nowrap" },
  "& small": { font: "400 12px/24px var(--jsb-font-mono)", color: "var(--jsb-muted)", whiteSpace: "nowrap" },
});
const Toggle = styled("button")({
  flex: "none", display: "grid", placeItems: "center", padding: 0, margin: 0, width: 24, height: 24, border: 0, borderRadius: "50%", background: "transparent", color: "inherit", cursor: "pointer",
  "&:hover": { background: "color-mix(in srgb, currentColor 22%, transparent)" }, "&:focus-visible": { outline: FOCUS_RING, outlineOffset: 2 },
});

const HANDLES = [
  { type: "target", position: Position.Top, x: 0, y: 0, width: 1, height: 1 },
  { type: "source", position: Position.Bottom, x: 0, y: 0, width: 1, height: 1 },
];
const Ends = () => (<><Handle type="target" position={Position.Top} isConnectable={false} /><Handle type="source" position={Position.Bottom} isConnectable={false} /></>);

function MapNode({ data }) {
  const { node, diameter, onToggle } = data;
  const isModules = node.files.length === 0;
  const button = node.expandable || node.expanded ? (
    <Toggle type="button" className="nokey nodrag nopan" onClick={(event) => { event.stopPropagation(); onToggle(node.id, !node.expanded); }}
      aria-label={node.expanded ? `Collapse ${shortNameOf(node)}` : `Expand ${shortNameOf(node)} into ${node.childCount}`}>
      <Icon name={node.expanded ? "skip" : "plus"} size={node.expanded ? 14 : 11} />
    </Toggle>
  ) : null;
  if (node.expanded) {
    return (<Group><Ends /><header>{button}<b>{shortNameOf(node)}</b><small>{node.childCount}</small></header></Group>);
  }
  return (
    <Circle data-kind={node.kind} data-empty={node.key === null && !isModules} title={describeNode(node)}>
      <Ends />
      <span className="anchor"><span className="disc" style={{ width: diameter, height: diameter }} />{button}</span>
      <span className="name">{cut(shortNameOf(node))}</span>
    </Circle>
  );
}

/** The control point of a curve that bends by a part of its length */
function getControl(from, to, part) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const bend = Math.sign(part) * Math.min(260, length * Math.abs(part));
  return { x: (from.x + to.x) / 2 + (dy / length) * bend, y: (from.y + to.y) / 2 - (dx / length) * bend };
}
/** The bend of an edge that crosses the fewest circles. The two directions of a pair only bend to their own side, so that they never overlap */
function getBend(from, to, circles, isMutual) {
  let best = 0.2;
  let fewest = Infinity;
  for (const part of isMutual ? [0.2, 0.3, 0.12, 0.42] : [0.2, -0.2, 0.3, -0.3, 0.1, -0.1, 0.42, -0.42]) {
    const control = getControl(from, to, part);
    let crossed = 0;
    for (const circle of circles) {
      if (circle === from || circle === to) continue;
      for (let step = 1; step < 12; step += 1) {
        const t = step / 12;
        const x = (1 - t) ** 2 * from.x + 2 * t * (1 - t) * control.x + t ** 2 * to.x;
        const y = (1 - t) ** 2 * from.y + 2 * t * (1 - t) * control.y + t ** 2 * to.y;
        if (Math.hypot(x - circle.x, y - circle.y) < circle.r + 8) { crossed += 1; break; }
      }
    }
    if (crossed < fewest) { fewest = crossed; best = part; }
    if (crossed === 0) break;
  }
  return best;
}

/** One curve from the border of a circle to the border of the other */
function MapEdge({ id, data, style, markerEnd }) {
  const { from, to, control: { x: cx, y: cy } } = data;
  const leave = Math.hypot(cx - from.x, cy - from.y) || 1;
  const arrive = Math.hypot(to.x - cx, to.y - cy) || 1;
  const x1 = from.x + ((cx - from.x) / leave) * (from.r + 2);
  const y1 = from.y + ((cy - from.y) / leave) * (from.r + 2);
  const x2 = to.x - ((to.x - cx) / arrive) * (to.r + 3);
  const y2 = to.y - ((to.y - cy) / arrive) * (to.r + 3);
  return <BaseEdge id={id} path={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`} style={style} markerEnd={markerEnd} interactionWidth={16} />;
}
const NODE_TYPES = { map: MapNode };
const EDGE_TYPES = { map: MapEdge };

const Canvas = styled("div")({
  position: "relative", height: "100%", minHeight: 0,
  "& .react-flow": {
    "--xy-background-color": "transparent", "--xy-attribution-background-color": "transparent", "--xy-controls-button-background-color": "var(--jsb-card)",
    "--xy-controls-button-background-color-hover": "var(--jsb-paper)", "--xy-controls-button-color": "var(--jsb-ink)", "--xy-controls-button-border-color": "var(--jsb-line)", "--xy-controls-box-shadow": "none",
  },
  "& .react-flow__attribution a": { color: "var(--jsb-muted)" },
  "& .react-flow__controls": { border: "1px solid var(--jsb-line-strong)", borderRadius: "var(--jsb-radius)", overflow: "hidden" },
  "& .react-flow__handle": { opacity: 0, pointerEvents: "none", minWidth: 1, minHeight: 1, width: 1, height: 1 },
  "& .react-flow__node:focus-visible, & .react-flow__edge:focus-visible": { outline: FOCUS_RING, outlineOffset: 3, borderRadius: 8 },
  "&[data-far] .anchor button:not(:focus-visible)": { opacity: 0 },
  "& .react-flow__node": { transition: "opacity 120ms ease-out" },
  "& .react-flow__node.is-dim": { opacity: 0.2 },
  "& .react-flow__node.is-selected .disc": { boxShadow: "0 0 0 4px var(--jsb-card), 0 0 0 7px var(--jsb-accent)" },
  "& .react-flow__edge": { cursor: "pointer", transition: "opacity 120ms ease-out" },
  // The line is translucent and the arrow head is not, so that the direction reads from far
  "& .react-flow__edge-path": { strokeOpacity: "var(--edge-opacity)" },
  "& .react-flow__edge.tone-bad .react-flow__edge-path, & .react-flow__edge.tone-warn .react-flow__edge-path": { strokeOpacity: 0.8 },
  "& .react-flow__edge.is-lit .react-flow__edge-path, & .react-flow__edge:hover .react-flow__edge-path": { strokeOpacity: 1 },
  "& .react-flow__edge.is-dim": { opacity: 0.06 },
  "@media (prefers-reduced-motion: reduce)": { "& *": { transition: "none !important" } },
});
const Status = styled("div")({
  display: "flex", alignItems: "center", gap: 10, padding: "6px 12px", border: "1px solid var(--jsb-line-strong)", borderRadius: "var(--jsb-radius)", background: "var(--jsb-card)", color: "var(--jsb-ink)", font: "400 13px/1.45 var(--jsb-font-body)",
  "& button": { font: "600 12.5px var(--jsb-font-body)", color: "var(--jsb-accent)", background: "none", border: 0, cursor: "pointer", padding: "2px 4px", "&:focus-visible": { outline: FOCUS_RING } },
});

/** Names keep a readable size while the user zooms out */
function LabelScale({ target }) {
  const { zoom } = useViewport();
  useEffect(() => {
    const scale = Math.min(1.7, Math.max(1, 0.82 / zoom));
    target.current?.style.setProperty("--label-scale", String(scale));
    target.current?.toggleAttribute("data-far", zoom < 0.32);
    target.current?.querySelectorAll("marker[id^='head-']").forEach((marker) => { marker.setAttribute("markerWidth", String(13 * scale)); marker.setAttribute("markerHeight", String(13 * scale)); });
  }, [zoom, target]);
  return null;
}

function useLayout(graph, direction) {
  const [drawn, setDrawn] = useState(null);
  const [status, setStatus] = useState("running");
  const running = useRef(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const sizes = getSizes(graph.nodes);
    const started = performance.now();
    let isCurrent = true;
    setStatus("running");
    const layout = startLayout(graph.nodes, graph.edges, sizes, direction);
    running.current = layout;
    layout.result.then((boxes) => {
      if (!isCurrent) return;
      setDrawn({ graph, sizes, boxes, time: performance.now() - started });
      setStatus("done");
    }, () => isCurrent && setStatus("failed"));
    return () => { isCurrent = false; layout.cancel(); };
  }, [graph, direction, attempt]);
  return { drawn, status, retry: () => setAttempt((current) => current + 1), cancel: () => { running.current?.cancel(); setStatus("cancelled"); } };
}

function Flow({ graph, target, selection, onSelect, onToggle, isStale, direction, onTime, minWeight, onMinWeight }) {
  const { drawn, status, cancel, retry } = useLayout(graph, direction);
  const flow = useReactFlow();
  const canvas = useRef(null);
  const [isSlow, setSlow] = useState(false);

  useEffect(() => {
    if (status !== "running") return setSlow(false);
    const timer = setTimeout(() => setSlow(true), 400);
    return () => clearTimeout(timer);
  }, [status, graph]);
  useEffect(() => {
    if (!drawn) return;
    onTime({ layout: drawn.time, nodes: drawn.graph.nodes.length, edges: drawn.graph.edges.length });
    const frame = requestAnimationFrame(() => {
      const all = [...drawn.boxes.values()];
      if (all.length === 0) return;
      const goal = target && drawn.boxes.get(target.id);
      if (goal && target.isExpanded) {
        // At least this wide, so that a group of two parts does not fill the Map
        const width = Math.max(goal.width + 120, 760);
        const height = Math.max(goal.height + 120, 440);
        flow.fitBounds({ x: goal.x + goal.width / 2 - width / 2, y: goal.y + goal.height / 2 - height / 2, width, height }, { padding: 0, duration: 250 });
        return;
      }
      if (goal) {
        flow.setCenter(goal.x + goal.width / 2, goal.y + goal.height / 2, { zoom: flow.getZoom(), duration: 250 });
        return;
      }
      const right = Math.max(...all.map((box) => box.x + box.width));
      const bottom = Math.max(...all.map((box) => box.y + box.height));
      // Room for the names, which grow when the Map is far, and never so close that a small project looks huge
      const extra = Math.max(0, 900 - right) / 2;
      flow.fitBounds({ x: -30 - extra, y: -30, width: right + 60 + 2 * extra, height: bottom + 80 }, { padding: 0.05, duration: 250 });
    });
    return () => cancelAnimationFrame(frame);
    // Only a new drawing moves the Map: the node to go to comes with the options that caused it
  }, [drawn, flow, onTime]);

  const { nodes, edges } = useMemo(() => {
    if (!drawn) return { nodes: [], edges: [] };
    const { graph: shown, boxes, sizes } = drawn;
    const parents = new Map(shown.nodes.map((node) => [node.id, node.parent]));
    const isInside = (id, ancestor) => { for (let current = id; current; current = parents.get(current)) if (current === ancestor) return true; return false; };
    const lit = new Set();
    const near = new Set();
    if (selection?.kind === "edge") {
      const edge = shown.edges.find(({ id }) => id === selection.id);
      if (edge) { lit.add(edge.id); near.add(edge.from).add(edge.to); }
    } else if (selection) {
      for (const node of shown.nodes) if (isInside(node.id, selection.id)) near.add(node.id);
      for (const edge of shown.edges) if (isInside(edge.from, selection.id) || isInside(edge.to, selection.id)) { lit.add(edge.id); near.add(edge.from).add(edge.to); }
    }
    const isFocused = near.size > 0;
    const circles = new Map();
    const most = Math.max(1, ...shown.edges.map((edge) => edge.dependencies.length));
    const getEnds = (edge) => {
      const from = circles.get(edge.from);
      const to = circles.get(edge.to);
      drawn.bends ??= new Map();
      if (!drawn.bends.has(edge.id)) drawn.bends.set(edge.id, getControl(from, to, getBend(from, to, drawn.leaves ??= shown.nodes.filter((node) => !node.expanded).map((node) => circles.get(node.id)), edge.mutual)));
      return { from, to, control: drawn.bends.get(edge.id) };
    };
    return {
      nodes: shown.nodes.map((node) => {
        const box = boxes.get(node.id);
        const { diameter } = sizes.get(node.id);
        circles.set(node.id, { x: box.x + box.width / 2, y: box.y + diameter / 2, r: diameter / 2 });
        const isSelected = selection?.kind === "node" && selection.id === node.id;
        return {
          id: node.id, type: "map", position: { x: box.x, y: box.y }, width: box.width, height: box.height, handles: HANDLES, zIndex: node.expanded ? 1 : 2, style: node.expanded ? { pointerEvents: "none" } : undefined, selected: isSelected,
          className: `${isFocused && !node.expanded && !near.has(node.id) ? "is-dim" : ""} ${isSelected ? "is-selected" : ""}`, data: { node, diameter, onToggle }, ariaLabel: describeNode(node),
        };
      }),
      edges: shown.edges.map((edge) => {
        const tone = toneOf(edge);
        const isLit = lit.has(edge.id);
        const width = 1 + (4.5 * Math.log(1 + edge.dependencies.length)) / Math.log(1 + most);
        return {
          id: edge.id, source: edge.from, target: edge.to, type: "map", selected: selection?.kind === "edge" && selection.id === edge.id,
          className: `tone-${tone} ${isLit ? "is-lit" : isFocused ? "is-dim" : ""}`,
          style: { stroke: TONES[tone], strokeWidth: width, strokeDasharray: tone === "bad" ? "7 5" : undefined },
          markerEnd: `head-${tone}`,
          ariaLabel: `${count(edge.dependencies.length, "dependency", "dependencies")} from ${edge.from} to ${edge.to}${edge.verdicts.disallowed ? `, ${edge.verdicts.disallowed} disallowed` : ""}`,
          data: getEnds(edge),
        };
      }),
    };
  }, [drawn, selection, onToggle]);

  const change = (kind) => (changes) => {
    for (const item of changes.toArray()) {
      if (item.type !== "select") continue;
      if (item.selected) onSelect({ kind, id: item.id });
      else if (selection?.kind === kind && selection.id === item.id) onSelect(null);
    }
  };
  return (
    <Canvas ref={canvas} style={{ ...(isStale || (status === "running" && isSlow) ? DIMMED : UNDIMMED), "--edge-opacity": Math.max(0.16, Math.min(0.45, 45 / Math.max(1, drawn?.graph.edges.length ?? 1))) }}
      onKeyDownCapture={(event) => { if (event.key === "Escape") { event.stopPropagation(); onSelect(null); }
        // Space selects what has the focus, and must not scroll the page too
        if (event.key === " " && event.target.matches(".react-flow__node, .react-flow__edge")) event.preventDefault(); }}>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          {Object.entries(TONES).map(([tone, color]) => (
            <marker key={tone} id={`head-${tone}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
              <path d="M0 0.8 L10 5 L0 9.2 L2.4 5 z" fill={color} />
            </marker>
          ))}
        </defs>
      </svg>
      <ReactFlow nodes={nodes} edges={edges} nodeTypes={NODE_TYPES} edgeTypes={EDGE_TYPES} onNodesChange={change("node")} onEdgesChange={change("edge")} onPaneClick={() => onSelect(null)}
        nodesDraggable={false} nodesConnectable={false} deleteKeyCode={null} multiSelectionKeyCode={null} selectionKeyCode={null} minZoom={0.05} maxZoom={2.5} zoomOnDoubleClick={false} elevateEdgesOnSelect={false} elevateNodesOnSelect={false} panActivationKeyCode={null}>
        <LabelScale target={canvas} />
        <Controls showInteractive={false} position="bottom-left" />
        <Panel position="top-center">
          {status === "running" && isSlow ? <Status role="status">Placing {count(graph.nodes.length, "node")} and {count(graph.edges.length, "edge")}…<button type="button" onClick={cancel}>Cancel</button></Status> : null}
          {status === "cancelled" ? <Status role="status">Layout cancelled. The Map shows the previous one.<button type="button" onClick={retry}>Try again</button></Status> : null}
          {status === "done" && graph.edges.length > NOTICE_ABOVE ? (
            <Status role="status">{count(graph.edges.length, "edge")} are hard to read.<button type="button" onClick={() => onMinWeight(minWeight + 2)}>Hide those with fewer than {minWeight + 2} dependencies</button></Status>
          ) : null}
        </Panel>
      </ReactFlow>
      {graph.nodes.length === 0 ? <div style={{ position: "absolute", inset: "40% 0 auto", display: "grid", placeItems: "center" }}><Note>The filters hide every file and dependency.</Note></div> : null}
    </Canvas>
  );
}

export const MapView = (props) => (<ReactFlowProvider><Flow {...props} /></ReactFlowProvider>);
