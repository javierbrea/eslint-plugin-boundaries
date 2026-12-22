import type { StateTone } from "@boundaries/ui-kit";

/** How a verdict is shown */
export type VerdictText = {
  /** What it says, such as `Allowed` */
  readonly label: string;
  /** The name of its icon in the `Icon` of `@boundaries/ui-kit`. The names are written here because a `ui-helper` does not import the components of the package, and the `IconName` of the icon accepts them */
  readonly icon: "check" | "cross" | "skip";
  /** The tone of its icon, its text and its edges */
  readonly tone: StateTone;
};
