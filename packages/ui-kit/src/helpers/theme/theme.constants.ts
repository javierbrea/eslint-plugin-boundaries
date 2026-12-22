/** Class of the root element, the scope of every MUI variable and style */
export const ROOT_CLASS = "jsb-play-root";

/** Key of the Emotion cache, the prefix of its class names */
export const CACHE_KEY = "jsb-play";

/** Keyboard focus ring of every button, tab and toggle. A pane that draws a ring of its own, such as a scrolling panel or a row of the tree, uses it too, with the offset that suits where it sits */
export const FOCUS_RING = "2px solid var(--jsb-accent)";

/** Hover over a row or a toggle: the soft accent, fainter than a selection */
export const HOVER_BACKGROUND =
  "color-mix(in srgb, var(--jsb-accent-soft) 60%, transparent)";

/** The look of a control that stands out because its value is not the default one, which has a `data-highlighted` attribute then. It goes after the hover style of the control, so that it wins while the pointer is over it. */
export const HIGHLIGHTED = {
  "&[data-highlighted]": {
    borderColor: "var(--jsb-accent)",
    backgroundColor: "var(--jsb-accent-soft)",
  },
} as const;

/** The style of text that screen readers read and that is never drawn, such as a live region that announces what the screen shows in another way */
export const VISUALLY_HIDDEN = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  border: 0,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
} as const;

/** The style of a region whose content is out of date: it fades, and comes back when the content is up to date. While it is faded, its text is below 4.5:1: the fade was kept on purpose over cues that keep the contrast, such as a grayscale. */
export const DIMMED = {
  opacity: 0.5,
  transition: "opacity 120ms ease-out",
} as const;

/** The style of the same region while its content is up to date, which `DIMMED` fades from. */
export const UNDIMMED = {
  opacity: 1,
  transition: DIMMED.transition,
} as const;
