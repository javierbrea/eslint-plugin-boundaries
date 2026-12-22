/** The name that the container queries of the frame give to it */
export const FRAME_CONTAINER = "graph";

/** The container query of a frame with no room for the inspector next to the view. It asks for the width of the frame and not for the one of the page, because the host chooses how much of the page the graph takes */
export const NARROW_FRAME = `@container ${FRAME_CONTAINER} (width < 760px)`;
