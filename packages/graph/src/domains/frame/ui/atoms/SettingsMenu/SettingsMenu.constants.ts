import type { AnimationsSetting } from "@/domains/session/helpers/settings";

/** The accessible name of the button and of its menu, and what the tooltip of the button says */
export const SETTINGS_LABEL = "Settings";

/** The heading of the choice of when the graph animates what changes */
export const ANIMATIONS_LABEL = "Animations";

/** What the user can choose about the animations, in the order it is listed */
export const ANIMATIONS_OPTIONS: readonly {
  readonly id: AnimationsSetting;
  readonly label: string;
}[] = [
  { id: "auto", label: "Auto" },
  { id: "on", label: "On" },
  { id: "off", label: "Off" },
];
