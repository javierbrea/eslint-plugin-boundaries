// The `@boundaries/ui-kit/playwright` entry: the Playwright page objects of the components and the base that a consumer extends for its own. It runs in Node.js, inside the Playwright runner, and its build imports nothing but `@playwright/test`. A page object is exported from here, by file, beside the jsdom sibling it mirrors
export { CountBadgePom } from "@/atoms/CountBadge/CountBadge.pom.playwright";
export { DraftFieldPom } from "@/atoms/DraftField/DraftField.pom.playwright";
export { PaneHeadPom } from "@/atoms/PaneHead/PaneHead.pom.playwright";
export { CopyButtonPom } from "@/molecules/CopyButton/CopyButton.pom.playwright";
export { DisclosurePom } from "@/molecules/Disclosure/Disclosure.pom.playwright";
export { OptionMenuPom } from "@/molecules/OptionMenu/OptionMenu.pom.playwright";
export { Pom } from "@/testing/pom/pom.playwright";
export type {
  PomChildOptions,
  PomOptions,
  PomSearchBase,
} from "@/testing/pom/pom.types.playwright";
