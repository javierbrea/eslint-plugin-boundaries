import { useLayoutEffect, useRef } from "react";

import type { FocusCheck, FocusHandlers } from "./useFocusFallback.types";

/**
 * Gives the focus to another element when the one that has it inside a container leaves the page, as {@link useFocusFallback} does, for a container that has parts that render without it. A library that keeps its own state has them, and the container cannot see what they remove.
 * @param focusFallback Gives the focus to the element that takes it then. It is called after a render that removes what had the focus.
 * @returns The handlers of the container, and the function that those parts call after they render.
 */
export function useFocusCheck(focusFallback: () => void): FocusCheck {
  const focusedRef = useRef<Element | null>(null);

  /** Gives the focus to the other element once for each one that leaves with it, so that a later render takes it from nobody */
  function checkFocus(): void {
    if (focusedRef.current?.isConnected === false) {
      focusedRef.current = null;
      focusFallback();
    }
  }

  // After every render, because any of them can remove what has the focus. React sends no blur event for an element that it removes, so the reference still has it
  useLayoutEffect(checkFocus);

  return {
    focusHandlers: {
      onFocus: ({ target }) => {
        focusedRef.current = target;
      },
      onBlur: () => {
        focusedRef.current = null;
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
