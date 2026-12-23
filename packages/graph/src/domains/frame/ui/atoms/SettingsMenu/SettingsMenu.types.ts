import type { AnimationsSetting } from "@/domains/session/helpers/settings";

/** Props of {@link SettingsMenu} */
export type SettingsMenuProps = {
  /** When the graph animates what changes, which the menu marks as the current choice */
  readonly animations: AnimationsSetting;
  /** Called with the choice of the user when it is not the current one, once the menu has started to close */
  readonly onAnimationsChange: (animations: AnimationsSetting) => void;
};
