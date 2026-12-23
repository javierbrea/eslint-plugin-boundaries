/** What React Flow calls an edge for assistive technology. It tells an edge from a node, since both are groups */
export const EDGE_ROLE_DESCRIPTION = "edge";

/** The class and the width of the invisible line that takes the pointer, because the one that is drawn is too thin to press. The canvas paints it while the edge has the keyboard focus. The class is the one that React Flow gives to its own */
export const PRESS_CLASS = "react-flow__edge-interaction";
export const PRESS_WIDTH = 16;
