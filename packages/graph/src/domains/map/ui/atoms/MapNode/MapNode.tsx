import { FOCUS_RING, Icon } from "@boundaries/ui-kit";
import { styled } from "@mui/material/styles";
import { Handle, Position } from "@xyflow/react";
import type { ReactNode } from "react";

import { FAR_ATTRIBUTE } from "./MapNode.constants";
import type { MapNodeProps } from "./MapNode.types";

/** Passes to the element every prop but the ones that only choose its style */
const STYLE_OPTIONS = {
  shouldForwardProp: (prop: PropertyKey) => prop !== "isBox",
};

/** What the parts that change with the kind of node take */
type PartProps = {
  /** Whether the node is a box with its children inside, and not a circle */
  isBox: boolean;
};

const Frame = styled(
  "div",
  STYLE_OPTIONS
)<PartProps>(({ isBox }) => ({
  boxSizing: "border-box",
  width: "100%",
  height: "100%",
  ...(isBox && {
    padding: "8px 10px",
    border: "1px solid var(--jsb-line-strong)",
    borderRadius: "var(--jsb-radius-xl)",
    background: "color-mix(in srgb, var(--jsb-accent-soft) 55%, transparent)",
    "&[data-selected]": {
      borderColor: "var(--jsb-accent)",
      boxShadow: "0 0 0 1px var(--jsb-accent)",
    },
  }),
}));

// The part of the node that takes the pointer. It is the head of a box, because the edges below the rest of it must take the pointer
const Head = styled(
  "div",
  STYLE_OPTIONS
)<PartProps>(({ isBox }) => ({
  display: "flex",
  alignItems: "center",
  cursor: "pointer",
  pointerEvents: "auto",
  ...(isBox
    ? {
        gap: 6,
        width: "max-content",
        padding: "0 8px 0 2px",
        borderRadius: "var(--jsb-radius)",
        background: "var(--jsb-card)",
        transform: "scale(var(--label-scale, 1))",
        transformOrigin: "0 0",
      }
    : {
        flexDirection: "column",
        "&:hover [data-look]": {
          boxShadow: "0 0 0 5px var(--jsb-accent-soft)",
        },
        "[data-selected] > & [data-look]": {
          boxShadow: "0 0 0 4px var(--jsb-card), 0 0 0 7px var(--jsb-accent)",
        },
      }),
}));

// What places the button: at the corner of the circle, or at the start of the head of the box
const Anchor = styled("span")({
  position: "relative",
  flex: "none",
  display: "grid",
});

const Disc = styled("span")({
  boxSizing: "border-box",
  borderRadius: "50%",
  background: "var(--jsb-accent)",
  "&[data-look='modules']": {
    border: "2px dashed var(--jsb-accent)",
    background: "var(--jsb-card)",
  },
  "&[data-look='none']": { background: "var(--jsb-faint)" },
});

const Toggle = styled(
  "button",
  STYLE_OPTIONS
)<PartProps>(({ isBox }) => ({
  display: "grid",
  placeItems: "center",
  margin: 0,
  padding: 0,
  borderRadius: "50%",
  color: "var(--jsb-accent)",
  cursor: "pointer",
  "&:focus-visible": {
    outline: FOCUS_RING,
    outlineWidth: "calc(2px * var(--ring-scale, 1))",
    outlineOffset: 2,
  },
  ...(isBox
    ? {
        width: 24,
        height: 24,
        border: 0,
        background: "transparent",
        "&:hover": { background: "var(--jsb-accent-soft)" },
      }
    : {
        position: "absolute",
        top: 0,
        right: 0,
        width: 20,
        height: 20,
        border: "1.5px solid var(--jsb-accent)",
        background: "var(--jsb-card)",
        translate: "45% -45%",
        transform: "scale(var(--label-scale, 1))",
        "&:hover": {
          background: "var(--jsb-accent)",
          color: "var(--jsb-accent-ink)",
        },
        // A button that cannot be seen takes no press meant for the circle. The keyboard still reaches it, and then it shows
        [`[${FAR_ATTRIBUTE}] &:not(:focus-visible)`]: {
          opacity: 0,
          pointerEvents: "none",
        },
      }),
}));

const Name = styled(
  "span",
  STYLE_OPTIONS
)<PartProps>(({ isBox, theme }) => ({
  ...theme.typography.monoLarge,
  fontWeight: theme.typography.fontWeightMedium,
  color: "var(--jsb-ink)",
  whiteSpace: "nowrap",
  ...(!isBox && {
    lineHeight: "20px",
    transform: "scale(var(--label-scale, 1))",
    transformOrigin: "50% 0",
    // The edges pass below the name
    textShadow:
      "0 0 3px var(--jsb-card), 0 0 3px var(--jsb-card), 0 0 3px var(--jsb-card)",
  }),
}));

const Count = styled("span")(({ theme }) => ({
  ...theme.typography.monoSmall,
  color: "var(--jsb-muted)",
  whiteSpace: "nowrap",
}));

// React Flow measures where the edges start and end in the page, so the node has both ends, although the Map draws its own curves
const End = styled(Handle)({ visibility: "hidden" });

/**
 * A node of the Map, drawn by React Flow: a circle with its name below, and at its corner the button that opens it, or a box around its children, with a head that has the button that closes it, its name and how many children it has. The button is in the same place of the tree in both, so that the keyboard focus stays on it when the node opens or closes.
 * @param props MapNode props.
 * @param props.id The id of the node.
 * @param props.data What it draws.
 * @param props.selected Whether it is selected.
 * @returns The node, as large as its container.
 */
export function MapNode({
  id,
  data,
  selected,
}: Readonly<MapNodeProps>): ReactNode {
  const { label, childCount, look, diameter, toggle, onToggle } = data;
  const isBox = diameter === 0;

  return (
    <Frame isBox={isBox} data-selected={selected ? "" : undefined}>
      <End type="target" position={Position.Top} isConnectable={false} />
      <End type="source" position={Position.Bottom} isConnectable={false} />
      <Head isBox={isBox} title={label}>
        <Anchor>
          {isBox ? null : (
            <Disc
              data-look={look}
              style={{ width: diameter, height: diameter }}
            />
          )}
          {toggle === null ? null : (
            <Toggle
              isBox={isBox}
              type="button"
              // React Flow leaves alone the keys, the drags and the pans that start in an element with these classes
              className="nokey nodrag nopan"
              aria-label={toggle.label}
              onClick={(clickEvent) => {
                // The click would also select the node
                clickEvent.stopPropagation();
                onToggle(id, !toggle.isExpanded);
              }}
            >
              <Icon
                name={toggle.isExpanded ? "skip" : "plus"}
                size={toggle.isExpanded ? 14 : 11}
              />
            </Toggle>
          )}
        </Anchor>
        <Name isBox={isBox}>{data.name}</Name>
        {isBox ? <Count>{childCount}</Count> : null}
      </Head>
    </Frame>
  );
}
