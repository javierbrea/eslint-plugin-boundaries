import { FOCUS_RING, HOVER_BACKGROUND } from "@boundaries/ui-kit";
import { styled } from "@mui/material/styles";
import type { CSSObject, Theme } from "@mui/material/styles";
import type { CSSProperties, ReactNode } from "react";

import { ONE_LINE } from "@/domains/inspector/ui/helpers/oneLine";
import { getShortName } from "@/shared/ui/helpers/groupText";

import type { InspectorRowProps } from "./InspectorRow.types";

/** What the styles of a row depend on */
type RowStyleProps = { hasMarker: boolean };

const ROW_OPTIONS = {
  shouldForwardProp: (prop: PropertyKey) => prop !== "hasMarker",
};

/**
 * The look of a row, whether it is a button or text.
 * @param props The props of the styled component.
 * @param props.theme The theme.
 * @param props.hasMarker Whether the row starts with a marker.
 * @returns The styles.
 */
function getRowStyles({
  theme,
  hasMarker,
}: RowStyleProps & { theme: Theme }): CSSObject {
  return {
    display: "grid",
    // The detail takes what it needs up to half of the row, so that a long one leaves room for the text
    gridTemplateColumns: hasMarker
      ? "16px minmax(0, 1fr) fit-content(50%)"
      : "minmax(0, 1fr)",
    alignItems: "center",
    gap: 8,
    boxSizing: "border-box",
    width: "100%",
    padding: "5px 6px",
    ...theme.typography.monoSmall,
    textAlign: "left",
    overflowWrap: "anywhere",
  };
}

const TextRow = styled("div", ROW_OPTIONS)<RowStyleProps>(getRowStyles);

// A list can have thousands of rows, so each one is a plain button and not one of MUI. The ring sits inside the row, where the scroll of the pane cannot clip it
const ButtonRow = styled("button", ROW_OPTIONS)<RowStyleProps>(getRowStyles, {
  margin: 0,
  border: 0,
  borderRadius: 4,
  background: "none",
  color: "inherit",
  cursor: "pointer",
  "&:hover": { background: HOVER_BACKGROUND },
  "&:focus-visible": { outline: FOCUS_RING, outlineOffset: -2 },
});

const Marker = styled("span")({ display: "inline-grid" });

const MainText = styled("span")({ ...ONE_LINE, display: "block" });

/** Turns a length into another one that is longer than any row, or below zero when the length is, so that `clamp` gives all or nothing with it */
const ALL_OR_NOTHING = 9999;

const Path = styled("span")({ display: "flex" });

// It is the whole path, which is what is read, copied and searched. The end of the path takes its place when it does not fit, so what is cut is before the end. An end as wide as the row leaves it a width that nobody sees, because Chrome and Safari copy no text of a box with none
const WholePath = styled("span")({ ...ONE_LINE, minWidth: "0.1px" });

// It draws the end of the path, only when the whole path is wider than the row. A path is written in a mono font, so its width is known by its length. The end is drawn by the style, because in the page it would be a second text: a screen reader and a copy would have the path in two parts, or its end twice
const PathEnd = styled("span")({
  ...ONE_LINE,
  flex: "none",
  maxWidth: `clamp(0px, (var(--path-width) - 100% + 0.5px) * ${ALL_OR_NOTHING}, 100%)`,
  "&::before": { content: "attr(data-end)" },
});

const Detail = styled("span")(({ theme }) => ({
  ...ONE_LINE,
  display: "block",
  color: "var(--jsb-muted)",
  ...theme.typography.monoCaption,
}));

const SecondLine = styled("span")(({ theme }) => ({
  ...ONE_LINE,
  display: "block",
  gridColumn: "2 / -1",
  color: "var(--jsb-muted)",
  ...theme.typography.monoCaption,
}));

/**
 * The path of a file in one line. When it does not fit, what is cut is before the name of the file, or before its folder for an index file, because that is what tells the rows of a list apart. A name that does not fit by itself is cut at its end.
 * @param path The path.
 * @returns The path, with the whole one in its tooltip.
 */
function renderPath(path: string): ReactNode {
  return (
    <Path
      title={path}
      style={{ "--path-width": `${path.length}ch` } as CSSProperties}
    >
      <WholePath>{path}</WholePath>
      <PathEnd
        aria-hidden="true"
        data-end={getShortName({ kind: "file", key: path })}
      />
    </Path>
  );
}

/**
 * A row of a list of the inspector: a marker, a text, a detail at its end and a second line, or only a text. It is a button when there is something to do with it, and text otherwise.
 * @param props InspectorRow props.
 * @param props.text What the row is about.
 * @param props.fullText The tooltip of that text.
 * @param props.isPath Whether that text is the path of a file.
 * @param props.marker The icon or the line at the start.
 * @param props.detail What the row says at its end.
 * @param props.fullDetail The tooltip of that detail.
 * @param props.secondLine What the row says under its text.
 * @param props.hint The tooltip of the rest of the row.
 * @param props.onPress Called when the user presses the row.
 * @param props.testId The test id of the root element.
 * @returns The row.
 */
export function InspectorRow({
  text,
  fullText = text,
  isPath = false,
  marker,
  detail,
  fullDetail,
  secondLine,
  hint,
  onPress,
  testId,
}: Readonly<InspectorRowProps>): ReactNode {
  const hasMarker = marker !== undefined;
  const path = isPath ? renderPath(text) : null;
  const content = hasMarker ? (
    <>
      <Marker>{marker}</Marker>
      {path ?? <MainText title={fullText}>{text}</MainText>}
      <Detail title={fullDetail}>{detail}</Detail>
      {secondLine === undefined ? null : (
        <SecondLine title={secondLine}>{secondLine}</SecondLine>
      )}
    </>
  ) : (
    (path ?? text)
  );

  return onPress === undefined ? (
    <TextRow hasMarker={hasMarker} title={hint} data-testid={testId}>
      {content}
    </TextRow>
  ) : (
    <ButtonRow
      type="button"
      hasMarker={hasMarker}
      title={hint}
      onClick={onPress}
      data-testid={testId}
    >
      {content}
    </ButtonRow>
  );
}
