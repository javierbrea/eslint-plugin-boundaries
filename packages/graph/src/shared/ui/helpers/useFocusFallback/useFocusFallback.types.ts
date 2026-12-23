import type { DOMAttributes } from "react";

/** The handlers of a container that tell what has the focus inside it */
export type FocusHandlers = Required<
  Pick<DOMAttributes<HTMLElement>, "onFocus" | "onBlur">
>;

/** What gives the focus of a container to another element, for a container that does not render each time that something inside it leaves the page */
export type FocusCheck = {
  /** The handlers of the container */
  readonly focusHandlers: FocusHandlers;
  /** Gives the focus to the other element when the one that had it has left the page. It is for what renders inside the container by itself, which calls it after each render */
  readonly checkFocus: () => void;
};

/** What has the focus inside a container */
export type FocusedPart = {
  /** The element that has it. A menu of the container has it out of the container in the page */
  readonly element: Element;
  /** The element of the container */
  readonly container: Element;
};
