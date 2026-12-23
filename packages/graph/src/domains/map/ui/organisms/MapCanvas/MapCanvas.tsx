import {
  DIMMED,
  FOCUS_RING,
  Note,
  TONE_COLORS,
  UNDIMMED,
} from "@boundaries/ui-kit";
import type { StateTone } from "@boundaries/ui-kit";
import Button from "@mui/material/Button";
import { styled } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { Controls, ReactFlow } from "@xyflow/react";
import type {
  EdgeChangeset,
  NodeChangeset,
  ReactFlowInstance,
} from "@xyflow/react";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import type {
  CSSProperties,
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
} from "react";

import { DrawListener } from "@/domains/map/ui/atoms/DrawListener";
import {
  MapEdge,
  PRESS_CLASS,
  PRESS_WIDTH,
} from "@/domains/map/ui/atoms/MapEdge";
import type { MapFlowEdge } from "@/domains/map/ui/atoms/MapEdge";
import { FAR_ATTRIBUTE, MapNode } from "@/domains/map/ui/atoms/MapNode";
import type { MapFlowNode } from "@/domains/map/ui/atoms/MapNode";
import { ViewPlacer } from "@/domains/map/ui/atoms/ViewPlacer";
import {
  getEdgeOpacity,
  getLabelScale,
  getMapFocus,
  getMapMotion,
  getRingScale,
  getTouched,
  isFarZoom,
} from "@/domains/map/ui/helpers/mapDrawing";
import type { MapDrawing } from "@/domains/map/ui/helpers/mapDrawing";
import type { GraphSelection } from "@/domains/session/helpers/selection";
import { useFocusCheck } from "@/shared/ui/helpers/useFocusFallback";

import {
  getFlowEdges,
  getFlowNodes,
  markEdges,
  markNodes,
} from "./flowElements";
import {
  ANIMATED_FADE_ATTRIBUTE,
  ARIA_LABELS,
  BOX_CLASS,
  CLEAR_FILTERS_LABEL,
  FOCUSED_ATTRIBUTE,
  MAP_CANVAS_TEST_ID,
  MAP_LABEL,
  NO_MATCH_TEXT,
  NOTHING_TEXT,
  TOUCHED_CLASS,
} from "./MapCanvas.constants";
import type { MapCanvasProps } from "./MapCanvas.types";

/** The elements of React Flow that take the focus and that Enter and Space select */
const NODE = ".react-flow__node";
const EDGE = ".react-flow__edge";

/** The element of React Flow that moves with the view, and holds every node and edge */
const VIEWPORT = ".react-flow__viewport";

/** What draws each kind of node and of edge. React Flow draws everything again when it gets another object */
const NODE_TYPES = { map: MapNode };
const EDGE_TYPES = { map: MapEdge };

/** What is drawn while no layout has placed anything */
const NO_DRAWING: MapDrawing = {
  graph: { nodes: [], edges: [] },
  placement: { boxes: new Map(), toggledNode: null },
};

/** How far and how near the user can go. The least is the one that fits a graph with a thousand nodes */
const LEAST_ZOOM = 0.03;
const MOST_ZOOM = 2.5;

/** The size of an arrow head while the names have their own size */
const HEAD_SIZE = 13;

/** The tones that an edge can have, each one with its arrow head */
const TONES = Object.keys(TONE_COLORS) as StateTone[];

const Canvas = styled("div")({
  position: "relative",
  height: "100%",
  minHeight: 0,
  "&:focus-visible": { outline: FOCUS_RING, outlineOffset: -2 },
});

const Drawing = styled("div")({
  position: "absolute",
  inset: 0,
  "& .react-flow": {
    "--xy-background-color": "transparent",
    "--xy-attribution-background-color": "transparent",
    "--xy-selection-background-color": "var(--jsb-accent-soft)",
    "--xy-selection-border": "1px dotted var(--jsb-accent)",
    "--xy-controls-button-background-color": "var(--jsb-card)",
    "--xy-controls-button-background-color-hover": "var(--jsb-paper)",
    "--xy-controls-button-color": "var(--jsb-ink)",
    "--xy-controls-button-color-hover": "var(--jsb-ink)",
    "--xy-controls-button-border-color": "var(--jsb-line)",
    "--xy-controls-box-shadow": "none",
  },
  "& .react-flow__controls": {
    border: "1px solid var(--jsb-line-strong)",
    borderRadius: "var(--jsb-radius)",
    overflow: "hidden",
  },
  "& .react-flow__controls-button:focus-visible, & .react-flow__attribution a:focus-visible":
    { outline: FOCUS_RING, outlineOffset: -2 },
  "& .react-flow__attribution a": { color: "var(--jsb-muted)" },

  [`& ${EDGE}`]: { cursor: "pointer" },
  // The stylesheet of React Flow draws no focus
  [`& ${NODE}:focus-visible, & ${EDGE}:focus-visible`]: {
    outline: FOCUS_RING,
    outlineWidth: "calc(2px * var(--ring-scale))",
    outlineOffset: "calc(3px * var(--ring-scale))",
    borderRadius: "var(--jsb-radius-lg)",
  },
  // The outline of an edge is a rectangle that others cross, and Safari draws none in an SVG, so its curve shows the focus too
  [`& ${EDGE}:focus-visible .${PRESS_CLASS}`]: {
    stroke: "var(--jsb-accent)",
    strokeOpacity: 0.7,
    strokeWidth: `max(${PRESS_WIDTH}px, ${PRESS_WIDTH / 2}px * var(--ring-scale))`,
  },
  [`& ${EDGE}.${TOUCHED_CLASS}, & ${EDGE}:hover, & ${EDGE}:focus-visible`]: {
    "--lit-opacity": 1,
  },
  // What the selection does not touch fades, except the boxes, which hold what it touches, and what has the focus
  [`&[${FOCUSED_ATTRIBUTE}] ${NODE}:not(.${TOUCHED_CLASS}):not(.${BOX_CLASS}):not(:focus-within)`]:
    { opacity: 0.2 },
  [`&[${FOCUSED_ATTRIBUTE}] ${EDGE}:not(.${TOUCHED_CLASS}):not(:focus-visible)`]:
    { opacity: 0.06 },
  // It depends on nothing of the selection, so that what faded also comes back little by little. Only the opacity of the whole node or edge changes so: a line under the pointer is lit at once
  [`&[${ANIMATED_FADE_ATTRIBUTE}] ${NODE}, &[${ANIMATED_FADE_ATTRIBUTE}] ${EDGE}`]:
    { transition: DIMMED.transition },
});

// It only holds the arrow heads, which the edges draw
const Heads = styled("svg")({ position: "absolute", width: 0, height: 0 });

// Over the drawing, and only where it has something to show
const Overlay = styled("div")({
  position: "absolute",
  top: 15,
  left: 0,
  right: 0,
  zIndex: 1,
  display: "flex",
  justifyContent: "center",
  pointerEvents: "none",
  "& > *": { pointerEvents: "auto" },
});

const Empty = styled("div")({
  position: "absolute",
  inset: 0,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 12,
  padding: 12,
});

/**
 * Says whether an element is out of what the canvas shows.
 * @param element The element.
 * @param canvas The canvas.
 * @returns Whether no part of it is in sight.
 */
function isOutOfSight(element: DOMRect, canvas: DOMRect): boolean {
  return (
    element.right < canvas.left ||
    element.left > canvas.right ||
    element.bottom < canvas.top ||
    element.top > canvas.bottom
  );
}

/**
 * Draws the Map with React Flow: a circle per node, a box around the children of the ones that are open, and a curve per edge, with the buttons that change the zoom. The user selects a node or an edge with the pointer or with Enter and Space, which fades what it does not touch, and clears the selection with Escape or on an empty place. The view goes to what a new layout is for, and only then. When what has the keyboard focus leaves the page, such as a node that a filter removes, the focus goes to the canvas.
 * @param props MapCanvas props.
 * @param props.drawing What to draw, or `null` while no layout has placed anything.
 * @param props.selection What is selected, which the drawing may not have.
 * @param props.expandedIds The ids of the nodes that the user has opened.
 * @param props.isDimmed Whether what is drawn is out of date, or about to be replaced.
 * @param props.isEmpty Whether the graph has nothing to draw.
 * @param props.animations What the user chose about the animations.
 * @param props.onSelect Called when the user selects a node or an edge, or nothing.
 * @param props.onToggle Called when the user opens or closes a node.
 * @param props.onClearFilters Called when the user removes the filters that leave nothing to draw. Without it no filter is set.
 * @param props.children What is shown over the drawing, at its top.
 * @param props.testId The test id of the root element, in place of the default one.
 * @returns The canvas, as large as its container.
 */
export function MapCanvas({
  drawing,
  selection,
  expandedIds,
  isDimmed,
  isEmpty,
  animations,
  onSelect,
  onToggle,
  onClearFilters,
  children,
  testId = MAP_CANVAS_TEST_ID,
}: Readonly<MapCanvasProps>): ReactNode {
  const flowId = useId();
  const canvasRef = useRef<HTMLDivElement>(null);
  const [flow, setFlow] = useState<ReactFlowInstance<
    MapFlowNode,
    MapFlowEdge
  > | null>(null);
  const [labelScale, setLabelScale] = useState(1);
  const [ringScale, setRingScale] = useState(1);
  const [isFar, setIsFar] = useState(false);

  // The page does not scroll, because the user is already looking at the Map
  const { focusHandlers, checkFocus } = useFocusCheck(() =>
    canvasRef.current?.focus({ preventScroll: true })
  );

  const drawn = drawing ?? NO_DRAWING;
  const { graph, placement } = drawn;
  const prefersReducedMotion = useMediaQuery(
    "(prefers-reduced-motion: reduce)"
  );
  const { isFadeAnimated, isMoveAnimated } = getMapMotion(
    graph,
    animations,
    prefersReducedMotion
  );
  const selectedId =
    selection?.kind === "node"
      ? selection.node.id
      : (selection?.edge.id ?? null);

  const getHeadId = useCallback(
    (tone: StateTone) => `${flowId}-${tone}`,
    [flowId]
  );
  const flowNodes = useMemo(
    () => getFlowNodes(drawn, expandedIds, onToggle),
    [drawn, expandedIds, onToggle]
  );
  const flowEdges = useMemo(
    () => getFlowEdges(drawn, getHeadId),
    [drawn, getHeadId]
  );
  // The selection may be something that a filter has just removed from the graph and the drawing still has, or the other way round. It touches nothing then, and nothing fades
  const touched = useMemo(
    () => getTouched(graph, selection),
    [graph, selection]
  );
  const nodes = useMemo(
    () => markNodes(flowNodes, touched.nodes, selectedId),
    [flowNodes, touched, selectedId]
  );
  const edges = useMemo(
    () => markEdges(flowEdges, touched.edges, selectedId),
    [flowEdges, touched, selectedId]
  );

  // Selecting something is several changes when something else is selected: one selects it, and another clears the other one. Only the first counts, because the Map clears its selection by itself
  const handleChanges = useCallback(
    (
      kind: GraphSelection["kind"],
      changes: NodeChangeset<MapFlowNode> | EdgeChangeset<MapFlowEdge>
    ) => {
      changes.toArray().forEach((change) => {
        if (change.type === "select" && change.selected) {
          onSelect({ kind, id: change.id });
        }
      });
    },
    [onSelect]
  );
  const handleNodeChanges = useCallback(
    (changes: NodeChangeset<MapFlowNode>) => handleChanges("node", changes),
    [handleChanges]
  );
  const handleEdgeChanges = useCallback(
    (changes: EdgeChangeset<MapFlowEdge>) => handleChanges("edge", changes),
    [handleChanges]
  );
  const clearSelection = useCallback(() => onSelect(null), [onSelect]);

  // Another layout is another object, and nothing else is: neither a selection nor other counts over the same boxes move the view
  const mapFocus = useMemo(() => getMapFocus(placement), [placement]);

  /**
   * Clears the selection with Escape, wherever the focus is in the canvas. The key that clears one goes no further, so that it does not also close a dialog of the host. With nothing selected it goes on to the page, except from the nodes and the edges, where React Flow would select the one that has the focus. It also keeps the space bar from scrolling the page when it selects.
   * @param keyEvent The event of the key.
   */
  function handleKey(keyEvent: ReactKeyboardEvent<HTMLDivElement>): void {
    const target = keyEvent.target as Element;

    if (keyEvent.key === "Escape") {
      if (selection !== null || target.closest(VIEWPORT) !== null) {
        keyEvent.stopPropagation();
      }
      clearSelection();
    } else if (keyEvent.key === " " && target.matches(`${NODE}, ${EDGE}`)) {
      keyEvent.preventDefault();
    }
  }

  /**
   * Brings into sight an edge or a button that the keyboard reaches. React Flow does it only for the nodes.
   * @param focusEvent The event of the focus.
   */
  function handleFocus(focusEvent: ReactFocusEvent<HTMLDivElement>): void {
    const { currentTarget, target } = focusEvent;

    if (
      flow === null ||
      target.matches(NODE) ||
      !target.matches(`${VIEWPORT} :focus-visible`)
    ) {
      return;
    }

    const box = target.getBoundingClientRect();

    if (isOutOfSight(box, currentTarget.getBoundingClientRect())) {
      const { x, y } = flow.screenToFlowPosition({
        x: box.left + box.width / 2,
        y: box.top + box.height / 2,
      });

      void flow.setCenter(x, y, { zoom: flow.getZoom() });
    }
  }

  return (
    <Canvas
      ref={canvasRef}
      tabIndex={-1}
      {...focusHandlers}
      onKeyDownCapture={handleKey}
      data-testid={testId}
    >
      <Overlay>{children}</Overlay>
      <Drawing
        {...{
          [FOCUSED_ATTRIBUTE]: touched.nodes.size > 0 ? "" : undefined,
          [ANIMATED_FADE_ATTRIBUTE]: isFadeAnimated ? "" : undefined,
          [FAR_ATTRIBUTE]: isFar ? "" : undefined,
        }}
        style={{
          opacity: (isDimmed ? DIMMED : UNDIMMED).opacity,
          transition: isMoveAnimated ? DIMMED.transition : undefined,
          ...({
            "--label-scale": labelScale,
            "--ring-scale": ringScale,
            "--edge-opacity": getEdgeOpacity(graph.edges.length),
          } as CSSProperties),
        }}
        onFocusCapture={handleFocus}
      >
        <Heads aria-hidden="true">
          <defs>
            {TONES.map((tone) => (
              <marker
                key={tone}
                id={getHeadId(tone)}
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth={HEAD_SIZE * labelScale}
                markerHeight={HEAD_SIZE * labelScale}
                markerUnits="userSpaceOnUse"
                orient="auto-start-reverse"
              >
                <path
                  d="M0 0.8 L10 5 L0 9.2 L2.4 5 z"
                  fill={TONE_COLORS[tone]}
                />
              </marker>
            ))}
          </defs>
        </Heads>
        <ReactFlow
          id={flowId}
          aria-label={MAP_LABEL}
          ariaLabelConfig={ARIA_LABELS}
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          onInit={setFlow}
          onMove={(_event, { zoom }) => {
            // It is not a number while React Flow moves the view little by little in a canvas that has just been shown, until it measures it
            if (Number.isFinite(zoom)) {
              setLabelScale(getLabelScale(zoom));
              setRingScale(getRingScale(zoom));
              setIsFar(isFarZoom(zoom));
            }
          }}
          onNodesChange={handleNodeChanges}
          onEdgesChange={handleEdgeChanges}
          onPaneClick={clearSelection}
          minZoom={LEAST_ZOOM}
          maxZoom={MOST_ZOOM}
          zoomOnDoubleClick={false}
          // The Map only shows: nothing is moved, joined or removed, and one thing is selected at a time
          nodesDraggable={false}
          nodesConnectable={false}
          // Each node and each edge says its layer
          zIndexMode="manual"
          // React Flow listens to these keys in the whole page, and takes them from it
          deleteKeyCode={null}
          selectionKeyCode={null}
          multiSelectionKeyCode={null}
          panActivationKeyCode={null}
          zoomActivationKeyCode={null}
        >
          <Controls showInteractive={false} position="bottom-left" />
          <DrawListener onDraw={checkFocus} />
          {flow === null ? null : (
            <ViewPlacer
              flow={flow}
              mapFocus={mapFocus}
              isAnimated={isMoveAnimated}
            />
          )}
        </ReactFlow>
      </Drawing>
      {isEmpty ? (
        <Empty>
          <Note>{onClearFilters ? NO_MATCH_TEXT : NOTHING_TEXT}</Note>
          {onClearFilters ? (
            <Button variant="outlined" onClick={onClearFilters}>
              {CLEAR_FILTERS_LABEL}
            </Button>
          ) : null}
        </Empty>
      ) : null}
    </Canvas>
  );
}
