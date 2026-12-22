import Button from "@mui/material/Button";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { styled } from "@mui/material/styles";
import { useId, useState } from "react";
import type { ReactNode } from "react";

import { Icon } from "@/atoms/Icon";
import { HIGHLIGHTED } from "@/helpers/theme";

import {
  OPTION_MENU_ALL_TEXT,
  OPTION_MENU_NONE_TEXT,
  OPTION_MENU_TEST_ID,
} from "./OptionMenu.constants";
import type { OptionMenuOption, OptionMenuProps } from "./OptionMenu.types";

// The outlined button of the theme, with the weight of the text around it instead of the bold one, since what it says is a value and not an action. The highlight has the specificity of the hover of the theme and comes after it, so it keeps its border while the pointer is over the button. It is never wider than what holds it, whatever is chosen
const Trigger = styled(Button)(({ theme }) => ({
  ...theme.typography.body2,
  gap: 5,
  maxWidth: "100%",
  padding: "0 8px 0 10px",
  ...HIGHLIGHTED,
}));

// It is always whole: in a button with no room for all, only what is chosen gets shorter
const Label = styled("span")({ flex: "none", color: "var(--jsb-muted)" });

const Choice = styled("span")({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
});

// An option takes the lines that it needs, because MUI keeps it in one and the menu cuts what does not fit. An option of one line is as tall as in any other menu
const Item = styled(MenuItem)({
  gap: 8,
  paddingTop: 5,
  paddingBottom: 5,
  whiteSpace: "normal",
  overflowWrap: "anywhere",
});

// As wide with the check as without it, so that the labels stay aligned
const CheckColumn = styled("span")({
  display: "inline-grid",
  placeItems: "center",
  flex: "none",
  width: 16,
  color: "var(--jsb-accent)",
});

/**
 * Says what is chosen in a multiple choice.
 * @param checked The checked options.
 * @param total How many options there are.
 * @returns `none`, `all`, the label of the only option that is checked, or how many of them are, such as `2 of 4`.
 */
function summarize(
  checked: readonly OptionMenuOption[],
  total: number
): string {
  if (checked.length === 0) {
    return OPTION_MENU_NONE_TEXT;
  }

  if (checked.length === total) {
    return OPTION_MENU_ALL_TEXT;
  }

  return checked.length === 1
    ? checked[0].label
    : `${checked.length} of ${total}`;
}

/**
 * A button that says what is chosen among some options, and opens a menu to choose again. The label is muted and what is chosen is in ink; in a single choice with no option checked, the label stands alone. What is chosen is cut when it does not fit, and is whole in its tooltip and in the menu. Picking an option of a single choice closes the menu, and picking one of a multiple choice checks or unchecks it and leaves the menu open. The owner keeps what is checked.
 * @param props OptionMenu props.
 * @param props.label What the button chooses, which is also the accessible name of the menu.
 * @param props.options The options to list.
 * @param props.selected The ids of the checked options.
 * @param props.isMultiple Whether several options can be checked at once, or none.
 * @param props.isHighlighted Whether the button stands out, because its choice is not the default one.
 * @param props.onChange Called with the ids of the checked options when the user changes them.
 * @param props.testId The test id of the root element, in place of the default one.
 * @returns The button and its menu, which opens inside the theme root.
 */
export function OptionMenu({
  label,
  options,
  selected,
  isMultiple = false,
  isHighlighted = false,
  onChange,
  testId = OPTION_MENU_TEST_ID,
}: Readonly<OptionMenuProps>): ReactNode {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const menuId = useId();
  const isOpen = anchor !== null;
  const checked = options.filter(({ id }) => selected.includes(id));
  const choice = isMultiple
    ? summarize(checked, options.length)
    : checked[0]?.label;

  const pick = (picked: OptionMenuOption): void => {
    const isChecked = checked.includes(picked);

    if (isMultiple) {
      onChange(
        options
          .filter((option) =>
            option === picked ? !isChecked : checked.includes(option)
          )
          .map(({ id }) => id)
      );
      return;
    }

    setAnchor(null);

    if (!isChecked) {
      onChange([picked.id]);
    }
  };

  return (
    <>
      <Trigger
        variant="outlined"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        data-highlighted={isHighlighted ? "" : undefined}
        data-testid={testId}
        endIcon={<Icon name="chevron-down" size={12} />}
        onClick={(click) => setAnchor(click.currentTarget)}
      >
        <Label>{label}</Label>
        {/* The space keeps the label and what is chosen as separate words for what reads the text of the button, such as assistive technology; a flex container drops it from the layout */}
        {choice === undefined ? null : (
          <>
            {" "}
            <Choice title={choice}>{choice}</Choice>
          </>
        )}
      </Trigger>
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={isOpen}
        onClose={() => setAnchor(null)}
        slotProps={{ list: { "aria-label": label } }}
      >
        {options.map((option) => {
          const isChecked = checked.includes(option);

          return (
            <Item
              key={option.id}
              role={isMultiple ? "menuitemcheckbox" : "menuitemradio"}
              aria-checked={isChecked}
              // The current option of a single choice has the look that the theme gives it and takes the focus when the menu opens. In a multiple choice, the checks alone say which ones are chosen
              selected={!isMultiple && isChecked}
              onClick={() => pick(option)}
            >
              <CheckColumn>
                {isChecked ? <Icon name="check" /> : null}
              </CheckColumn>
              {option.label}
            </Item>
          );
        })}
      </Menu>
    </>
  );
}
