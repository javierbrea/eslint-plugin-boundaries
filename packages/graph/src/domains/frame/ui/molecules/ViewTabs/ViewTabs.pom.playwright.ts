import { Pom } from "@boundaries/ui-kit/playwright";
import type { Locator } from "@playwright/test";

import { SettingsMenuPom } from "@/domains/frame/ui/atoms/SettingsMenu/SettingsMenu.pom.playwright";

import { GUIDE_LINK_LABEL, VIEW_TABS_TEST_ID } from "./ViewTabs.constants";

/** Page object of the view tabs, in a browser */
export class ViewTabsPom extends Pom {
  protected readonly defaultTestId = VIEW_TABS_TEST_ID;

  /**
   * The link to the guide.
   * @returns The locator, which matches nothing when there is no link.
   */
  private get guideLink(): Locator {
    return this.root.getByRole("link", { name: GUIDE_LINK_LABEL });
  }

  /**
   * The names of the views. It reads once and does not wait.
   * @returns A promise of the text of each tab, in order.
   */
  get labels(): Promise<string[]> {
    return this.root.getByRole("tab").allInnerTexts();
  }

  /**
   * The views that the tabs mark as the one on screen. It reads once and does not wait.
   * @returns A promise of the name of each selected tab, which is one.
   */
  get selectedLabels(): Promise<string[]> {
    return this.root.getByRole("tab", { selected: true }).allInnerTexts();
  }

  /**
   * What assistive technology announces about what is on screen. It reads once and does not wait.
   * @returns A promise of the text of the mark, which is empty when it is up to date.
   */
  get announcement(): Promise<string> {
    return this.readText(this.root.getByRole("status"));
  }

  /**
   * Whether there is a link to the guide. It reads once and does not wait.
   * @returns A promise of true when there is one.
   */
  get hasGuideLink(): Promise<boolean> {
    return this.guideLink.count().then((count) => count > 0);
  }

  /**
   * Where the link to the guide goes. It reads once and does not wait.
   * @returns A promise of the `href` attribute, or null when there is no link.
   */
  get guideHref(): Promise<string | null> {
    return this.readAttribute("href", this.guideLink);
  }

  /**
   * The settings of the graph, at the end of the row.
   * @returns The page object of the settings.
   */
  get settings(): SettingsMenuPom {
    return this.childPom(SettingsMenuPom);
  }

  /**
   * Chooses a view.
   * @param label The whole name of the view.
   */
  async select(label: string): Promise<void> {
    await this.root.getByRole("tab", { name: label, exact: true }).click();
  }
}
