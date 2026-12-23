import { IconPom, Pom, getContainerStyles } from "@boundaries/ui-kit/testing";
import { act, fireEvent } from "@testing-library/react";

import { SettingsMenuPom } from "@/domains/frame/ui/atoms/SettingsMenu/SettingsMenu.pom";

import {
  GUIDE_LINK_LABEL,
  VIEW_TABS_LABEL,
  VIEW_TABS_TEST_ID,
} from "./ViewTabs.constants";

/** Page object of the link to the guide, a part of the row: the page object of the row builds it, so it is not exported. It has no test id: it finds the link by its name, so that what it holds is never taken from another part of the row */
class GuideLinkPom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    return this.pickMatch(
      this.searchBase.queryAllByRole("link", { name: GUIDE_LINK_LABEL }),
      `the role "link" named ${GUIDE_LINK_LABEL}`
    );
  }

  /**
   * The icon of the link.
   * @returns The page object of the icon.
   */
  get icon(): IconPom {
    return this.childPom(IconPom);
  }
}

/** Page object of the view tabs */
export class ViewTabsPom extends Pom {
  protected readonly defaultTestId = VIEW_TABS_TEST_ID;

  /**
   * The tabs that assistive technology finds in the list of views.
   * @returns The elements, in order.
   */
  private get tabs(): HTMLElement[] {
    return this.scope.queryAllByRole("tab");
  }

  /**
   * A tab by its name.
   * @param label The whole name of the view.
   * @returns The element.
   * @throws When there is no view with that name.
   */
  private getTab(label: string): HTMLElement {
    return this.scope.getByRole("tab", { name: label });
  }

  /**
   * The links to the guide.
   * @returns The elements, which are one or none.
   */
  private get guideLinks(): HTMLElement[] {
    return this.scope.queryAllByRole("link", { name: GUIDE_LINK_LABEL });
  }

  /**
   * The mark of what is out of date, which is there with no text when nothing is.
   * @returns The element.
   */
  private get mark(): HTMLElement {
    return this.scope.getByRole("status");
  }

  /**
   * The accessible names of the tabs.
   * @returns The name of each tab, in order.
   */
  get labels(): string[] {
    return this.accessibleNames("tab");
  }

  /**
   * The views that the tabs mark as the one on screen.
   * @returns The name of each selected tab, which is one.
   */
  get selectedLabels(): string[] {
    return this.tabs
      .filter((tab) => tab.getAttribute("aria-selected") === "true")
      .map((tab) => tab.textContent);
  }

  /**
   * Whether assistive technology reads the tabs as one named list, which holds all of them and nothing else.
   * @returns True when the list with the name of the views holds every tab, and neither the link nor the button of the settings.
   */
  get isNamedList(): boolean {
    const [list] = this.scope.queryAllByRole("tablist", {
      name: VIEW_TABS_LABEL,
    });

    return (
      list !== undefined &&
      this.tabs.every((tab) => list.contains(tab)) &&
      this.guideLinks.every((link) => !list.contains(link)) &&
      !this.settings.isInside(list)
    );
  }

  /**
   * The ids of the panels that the tabs control.
   * @returns The `aria-controls` attribute of each tab, or null for a tab that controls none.
   */
  get controls(): (string | null)[] {
    return this.tabs.map((tab) => tab.getAttribute("aria-controls"));
  }

  /**
   * The tab that has the keyboard focus.
   * @returns Its name, or null when no tab has the focus.
   */
  get focusedLabel(): string | null {
    const focused = this.tabs.find((tab) => tab === document.activeElement);

    return focused === undefined ? null : focused.textContent;
  }

  /**
   * The tabs that the Tab key stops at.
   * @returns The name of each tab in the order of Tab, which is one.
   */
  get tabStops(): string[] {
    return this.tabs
      .filter((tab) => tab.tabIndex === 0)
      .map((tab) => tab.textContent);
  }

  /**
   * The height of each tab at least.
   * @returns The computed `min-height` of the tabs.
   */
  get tabMinHeights(): string[] {
    return this.tabs.map((tab) => getComputedStyle(tab).minHeight);
  }

  /**
   * What assistive technology announces about what is on screen.
   * @returns The text of the mark, which is empty when it is up to date.
   */
  get announcement(): string {
    return this.mark.textContent;
  }

  /**
   * The element of the mark, to tell whether it is the same one after a change.
   * @returns The element.
   */
  get markElement(): HTMLElement {
    return this.mark;
  }

  /**
   * The color of the mark.
   * @returns The computed value.
   */
  get markColor(): string {
    return getComputedStyle(this.mark).color;
  }

  /**
   * What a narrow frame shows of the mark.
   * @returns The text of its parts that no container query clips, and the conditions of the queries that clip the others.
   */
  get narrowMark(): { text: string; conditions: string[] } {
    const clips = Array.from(this.mark.childNodes, (part) => ({
      text: part.textContent ?? "",
      conditions:
        part instanceof HTMLElement
          ? getContainerStyles(part)
              .filter(({ style }) => style["clip-path"] === "inset(50%)")
              .map(({ condition }) => condition)
          : [],
    }));

    return {
      text: clips
        .filter(({ conditions }) => conditions.length === 0)
        .map(({ text }) => text)
        .join(""),
      conditions: clips.flatMap(({ conditions }) => conditions),
    };
  }

  /**
   * What the row says, from its start to its end.
   * @returns The text of each of its parts: the tabs, the mark, the link when there is one, and the button of the settings, which has an icon and no text.
   */
  get rowTexts(): string[] {
    return Array.from(this.root.children, (part) => part.textContent);
  }

  /**
   * Whether there is a link to the guide.
   * @returns True when there is one.
   */
  get hasGuideLink(): boolean {
    return this.guideLinks.length > 0;
  }

  /**
   * Where the link to the guide goes.
   * @returns The `href` attribute, or null when there is no link.
   */
  get guideHref(): string | null {
    return this.guideLinks.at(0)?.getAttribute("href") ?? null;
  }

  /**
   * Where the link to the guide opens.
   * @returns The `target` attribute, or null when it opens in the same page or there is no link.
   */
  get guideTarget(): string | null {
    return this.guideLinks.at(0)?.getAttribute("target") ?? null;
  }

  /**
   * The icon of the link to the guide.
   * @returns The page object of the icon, which is not rendered when there is no link.
   */
  get guideIcon(): IconPom {
    return this.childPom(GuideLinkPom).icon;
  }

  /**
   * The settings of the graph, at the end of the row.
   * @returns The page object of the settings.
   */
  get settings(): SettingsMenuPom {
    return this.childPom(SettingsMenuPom);
  }

  /**
   * Whether the button of the settings is what ends the row.
   * @returns True when the last part of the row holds it.
   */
  get isSettingsLast(): boolean {
    return this.settings.isInside(this.root.lastElementChild);
  }

  /**
   * How the row places the button of the settings.
   * @returns The computed `flex-shrink` and `margin-left` of the part of the row that ends it.
   */
  get settingsPlace(): Record<"flexShrink" | "marginLeft", string> {
    const { flexShrink, marginLeft } = getComputedStyle(
      this.root.lastElementChild as HTMLElement
    );

    return { flexShrink, marginLeft };
  }

  /**
   * Chooses a view.
   * @param label The name of the view.
   */
  select(label: string): void {
    fireEvent.click(this.getTab(label));
  }

  /**
   * Gives the keyboard focus to a tab.
   * @param label The name of the view.
   */
  focus(label: string): void {
    const tab = this.getTab(label);
    act(() => tab.focus());
  }

  /**
   * Presses a key in the tab that has the focus.
   * @param key The key, such as `ArrowRight`.
   */
  press(key: string): void {
    fireEvent.keyDown(document.activeElement as HTMLElement, { key });
  }
}
