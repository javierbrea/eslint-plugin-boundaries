import { Icon } from "@boundaries/ui-kit";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { styled } from "@mui/material/styles";
import Tooltip from "@mui/material/Tooltip";
import { useId, useState } from "react";
import type { ReactNode } from "react";

import type { AnimationsSetting } from "@/domains/session/helpers/settings";

import {
  ANIMATIONS_LABEL,
  ANIMATIONS_OPTIONS,
  SETTINGS_LABEL,
} from "./SettingsMenu.constants";
import type { SettingsMenuProps } from "./SettingsMenu.types";

// Its text starts where the column of the check of the items does
const Heading = styled("div")(({ theme }) => ({
  padding: "8px 10px",
  color: "var(--jsb-muted)",
  ...theme.typography.paneLabel,
}));

const Group = styled("ul")({ margin: 0, padding: 0, listStyle: "none" });

const Item = styled(MenuItem)({ gap: 8 });

// As wide with the check as without it, so that the labels stay aligned
const CheckColumn = styled("span")({
  display: "inline-grid",
  placeItems: "center",
  flex: "none",
  width: 16,
  color: "var(--jsb-accent)",
});

/**
 * A small button with a gear that opens the settings of the graph, which are few and seldom changed: when it animates what changes. Picking a setting closes the menu. The owner keeps what is chosen.
 * @param props SettingsMenu props.
 * @param props.animations When the graph animates what changes.
 * @param props.onAnimationsChange Called with the choice of the user when it is not the current one.
 * @returns The button and its menu, which opens inside the theme root.
 */
export function SettingsMenu({
  animations,
  onAnimationsChange,
}: Readonly<SettingsMenuProps>): ReactNode {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const menuId = useId();
  const headingId = useId();
  const isOpen = anchor !== null;

  const pick = (picked: AnimationsSetting): void => {
    setAnchor(null);

    if (picked !== animations) {
      onAnimationsChange(picked);
    }
  };

  return (
    <>
      <Tooltip title={SETTINGS_LABEL}>
        <IconButton
          size="small"
          aria-label={SETTINGS_LABEL}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-controls={isOpen ? menuId : undefined}
          onClick={(click) => setAnchor(click.currentTarget)}
        >
          <Icon name="gear" size={16} />
        </IconButton>
      </Tooltip>
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={isOpen}
        onClose={() => setAnchor(null)}
        // The button is at the end of its row, so the menu grows towards the start of it
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ list: { "aria-label": SETTINGS_LABEL } }}
      >
        {/* A menu holds only items and groups for assistive technology, so the element of the list says nothing */}
        <li role="none">
          <Heading id={headingId}>{ANIMATIONS_LABEL}</Heading>
          <Group role="group" aria-labelledby={headingId}>
            {ANIMATIONS_OPTIONS.map(({ id, label }) => {
              const isChecked = id === animations;

              return (
                <Item
                  key={id}
                  role="menuitemradio"
                  aria-checked={isChecked}
                  // The current choice has the look that the theme gives it and takes the focus when the menu opens
                  selected={isChecked}
                  onClick={() => pick(id)}
                >
                  <CheckColumn>
                    {isChecked ? <Icon name="check" /> : null}
                  </CheckColumn>
                  {label}
                </Item>
              );
            })}
          </Group>
        </li>
      </Menu>
    </>
  );
}
