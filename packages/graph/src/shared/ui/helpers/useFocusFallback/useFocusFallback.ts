import { useLayoutEffect, useRef } from "react";

import type {
  FocusCheck,
  FocusHandlers,
  FocusedPart,
} from "./useFocusFallback.types";

/**
 * Gives the focus to another element when the one that has it inside a container leaves the page, as {@link useFocusFallback} does, for a container that has parts that render without it. A library that keeps its own state has them, and the container cannot see what they remove.
 * @param focusFallback Gives the focus to the element that takes it then. It is called after a render that removes what had the focus.
 * @returns The handlers of the container, and the function that those parts call after they render.
 */
export function useFocusCheck(focusFallback: () => void): FocusCheck {
  const focusedRef = useRef<FocusedPart | null>(null);

  /** Gives the focus to the other element once for each one that leaves with it, so that a later render takes it from nobody */
  function checkFocus(): void {
    const focused = focusedRef.current;

    if (focused === null || focused.element.isConnected) {
      return;
    }

    focusedRef.current = null;
    // What is inside the container may have given it to something of its own, or the page to something out of it
    if (document.activeElement === document.body) {
      focusFallback();
    }

    // The browser tells nobody what takes the focus while its window does not have it, so what took it inside the container is read here
    const { activeElement } = document;
    const { container } = focused;

    if (activeElement !== null && container.contains(activeElement)) {
      focusedRef.current = { element: activeElement, container };
    }
  }

  // After every render, because any of them can remove what has the focus. React sends no blur event for an element that it removes, so the reference still has it
  useLayoutEffect(checkFocus);

  return {
    focusHandlers: {
      onFocus: ({ target, currentTarget }) => {
        focusedRef.current = { element: target, container: currentTarget };
      },
      onBlur: ({ target }) => {
        // An element that loses the focus to another one, or to none, is no longer the active one when the browser tells it. It still is when the window loses the focus, and gets it back with the window
        if (document.activeElement !== target) {
          focusedRef.current = null;
        }
      },
    },
    checkFocus,
  };
}

/**
 * Gives the focus to another element when the one that has it inside a container leaves the page, such as a button that goes away once it is pressed. The browser would leave it in no element, and the keyboard would start again from the top of the page or from another place in each browser.
 * @param focusFallback Gives the focus to the element that takes it then. It is called after a render that removes what had the focus.
 * @returns The handlers of the container. React sends them the events of the menus that its controls open too, wherever the page has them.
 */
export function useFocusFallback(focusFallback: () => void): FocusHandlers {
  return useFocusCheck(focusFallback).focusHandlers;
}
