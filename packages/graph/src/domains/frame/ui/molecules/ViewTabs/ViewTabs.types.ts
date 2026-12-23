import type { AnimationsSetting } from "@/domains/session/helpers/settings";

/** A view that the user can choose */
export type ViewTab = {
  /** Identifies the view among the others */
  readonly id: string;
  /** Its name */
  readonly label: string;
};

/** Props of {@link ViewTabs} */
export type ViewTabsProps = {
  /** The views, in order */
  readonly views: readonly ViewTab[];
  /** The id of the view on screen */
  readonly selected: string;
  /** Called with the id of the view that the user chooses */
  readonly onSelect: (id: string) => void;
  /** The id of the element that holds the view on screen */
  readonly panelId: string;
  /** Whether what is on screen under the tabs is out of date, because the project has changed */
  readonly isStale: boolean;
  /** URL of the guide of the graph; without it there is no link to it */
  readonly guideUrl?: string;
  /** When the graph animates what changes, which the settings show */
  readonly animations: AnimationsSetting;
  /** Called with the choice of the user about the animations when it is not the current one */
  readonly onAnimationsChange: (animations: AnimationsSetting) => void;
};
