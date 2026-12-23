/** Props of {@link DrawListener} */
export type DrawListenerProps = {
  /** Called when the page has the nodes and the edges that React Flow has just drawn, and no longer the ones that it removed */
  onDraw: () => void;
};
