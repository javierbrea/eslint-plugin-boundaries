import type { TypographyVariantsOptions } from "@mui/material/styles";
import type { CSSProperties } from "react";

// The text styles of the panes, by role. MUI only knows its own variants, so the theme declares these to read `theme.typography.mono` with its type
declare module "@mui/material/styles" {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- Declaration merging needs an interface
  interface TypographyVariants {
    /** The label that floats over the border of a field */
    fieldLabel: CSSProperties;
    /** The small uppercase label of a pane head or of a group in the inspector */
    paneLabel: CSSProperties;
    /** Body text a notch larger than the body, such as the message of a verdict */
    bodyLarge: CSSProperties;
    /** Mono text a notch larger than that of rows, such as the verdict of a dependency */
    monoLarge: CSSProperties;
    /** Mono text of rows, names, paths and inputs */
    mono: CSSProperties;
    /** Mono text a notch smaller, such as the facets of the inspector and the text mode */
    monoSmall: CSSProperties;
    /** Mono text for the detail under a name */
    monoCaption: CSSProperties;
    /** Small mono text: the count of a badge */
    monoTiny: CSSProperties;
    /** The smallest mono text: the tag that marks a node */
    monoMicro: CSSProperties;
    /** Mono text of a code area that has its own line pitch, such as the dependencies of a file */
    code: CSSProperties;
    /** The title of a dialog */
    dialogTitle: CSSProperties;
    /** The title of a pane that has nothing to show */
    title: CSSProperties;
    /** A large number, such as the count of a tile of the inspector */
    figure: CSSProperties;
  }

  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- Declaration merging needs an interface
  interface TypographyVariantsOptions {
    fieldLabel?: CSSProperties;
    paneLabel?: CSSProperties;
    bodyLarge?: CSSProperties;
    monoLarge?: CSSProperties;
    mono?: CSSProperties;
    monoSmall?: CSSProperties;
    monoCaption?: CSSProperties;
    monoTiny?: CSSProperties;
    monoMicro?: CSSProperties;
    code?: CSSProperties;
    dialogTitle?: CSSProperties;
    title?: CSSProperties;
    figure?: CSSProperties;
  }
}

/** Font families, which are tokens of the host */
const BODY_FONT = "var(--jsb-font-body)";
const MONO_FONT = "var(--jsb-font-mono)";
const DISPLAY_FONT = "var(--jsb-font-display)";

/** Font weights of the design: its bold is 600, so a heading, a button and the emphasis of a tooltip share it */
const REGULAR = 400;
const MEDIUM = 500;
const BOLD = 600;

/**
 * The type scale of the components, from the approved mockup. It is the `typography` of the MUI theme, which the panes read with `theme.typography.<variant>`, so that a size changes in one place. Sizes are in pixels, as the mockup draws them.
 *
 * It is a constant, besides being in the theme, for what is built before any theme exists, such as the theme of the code editor.
 */
export const TYPOGRAPHY = {
  fontFamily: BODY_FONT,
  fontWeightRegular: REGULAR,
  fontWeightMedium: MEDIUM,
  fontWeightBold: BOLD,
  h1: { fontFamily: DISPLAY_FONT },
  h2: { fontFamily: DISPLAY_FONT },
  h3: { fontFamily: DISPLAY_FONT },
  h4: { fontFamily: DISPLAY_FONT },
  h5: { fontFamily: DISPLAY_FONT },
  h6: { fontFamily: DISPLAY_FONT },
  // The body is 13 px; the buttons and the tabs are a notch smaller
  body1: {
    fontFamily: BODY_FONT,
    fontSize: "13px",
    fontWeight: REGULAR,
    lineHeight: 1.45,
  },
  body2: {
    fontFamily: BODY_FONT,
    fontSize: "12.5px",
    fontWeight: REGULAR,
    lineHeight: 1.45,
  },
  // The message of a verdict, a notch larger than the body
  bodyLarge: {
    fontFamily: BODY_FONT,
    fontSize: "13.5px",
    fontWeight: REGULAR,
    lineHeight: 1.45,
  },
  button: {
    fontSize: "12.5px",
    fontWeight: BOLD,
    letterSpacing: 0,
    textTransform: "none",
  },
  // Small text in the body font: a hint, a tooltip, a label
  caption: {
    fontFamily: BODY_FONT,
    fontSize: "12px",
    fontWeight: REGULAR,
    lineHeight: 1.45,
  },
  // The label that floats over the border of a field, a notch smaller than the text it names
  fieldLabel: {
    fontFamily: BODY_FONT,
    fontSize: "11px",
    fontWeight: MEDIUM,
    lineHeight: 1.3,
  },
  paneLabel: {
    fontFamily: MONO_FONT,
    fontSize: "10.5px",
    fontWeight: MEDIUM,
    letterSpacing: "0.14em",
    lineHeight: 1,
    textTransform: "uppercase",
  },
  // The verdict of a dependency, whose line is not the pitch of a code area
  monoLarge: {
    fontFamily: MONO_FONT,
    fontSize: "13px",
    fontWeight: REGULAR,
    lineHeight: 1.45,
  },
  mono: {
    fontFamily: MONO_FONT,
    fontSize: "12.5px",
    fontWeight: REGULAR,
    lineHeight: 1.45,
  },
  monoSmall: {
    fontFamily: MONO_FONT,
    fontSize: "12px",
    fontWeight: REGULAR,
    lineHeight: 1.45,
  },
  monoCaption: {
    fontFamily: MONO_FONT,
    fontSize: "11.5px",
    fontWeight: REGULAR,
    lineHeight: 1.45,
  },
  monoTiny: {
    fontFamily: MONO_FONT,
    fontSize: "11px",
    fontWeight: MEDIUM,
    lineHeight: 1,
  },
  // The tag that marks a node, such as the `target` of the tree
  monoMicro: {
    fontFamily: MONO_FONT,
    fontSize: "10.5px",
    fontWeight: REGULAR,
    lineHeight: 1,
  },
  // The 28 px of a line is the pitch of the dependencies of a file
  code: {
    fontFamily: MONO_FONT,
    fontSize: "13px",
    fontWeight: REGULAR,
    lineHeight: "28px",
  },
  // A host styles its headings, such as the website's tightened letter spacing, and the titles of the mockup have none
  dialogTitle: {
    fontFamily: DISPLAY_FONT,
    fontSize: "18px",
    fontWeight: BOLD,
    letterSpacing: "normal",
    lineHeight: 1.3,
  },
  title: {
    fontFamily: DISPLAY_FONT,
    fontSize: "16px",
    fontWeight: BOLD,
    letterSpacing: "normal",
    lineHeight: 1.3,
  },
  figure: {
    fontFamily: DISPLAY_FONT,
    fontSize: "20px",
    fontWeight: BOLD,
    lineHeight: 1.1,
  },
} satisfies TypographyVariantsOptions;
