// The `@boundaries/graph/playwright` entry: the Playwright page objects of the components and the base that a host extends for its own. It runs in Node.js, inside the Playwright runner, and its build imports nothing but `@playwright/test` and `@boundaries/ui-kit/playwright`, which holds the base and the page objects of the ui-kit. A page object of the graph is exported from here, by file, beside the jsdom sibling it mirrors
export { GraphPom } from "@/app/Graph.pom.playwright";
export { FiltersBarPom } from "@/domains/filters/modules/FiltersBar/FiltersBar.pom.playwright";
export { GroupByPickerPom } from "@/domains/filters/ui/molecules/GroupByPicker/GroupByPicker.pom.playwright";
export { FiltersLayoutPom } from "@/domains/filters/ui/templates/FiltersLayout/FiltersLayout.pom.playwright";
export { SettingsMenuPom } from "@/domains/frame/ui/atoms/SettingsMenu/SettingsMenu.pom.playwright";
export { ViewTabsPom } from "@/domains/frame/ui/molecules/ViewTabs/ViewTabs.pom.playwright";
export { InspectorPanePom } from "@/domains/inspector/modules/InspectorPane/InspectorPane.pom.playwright";
export { InspectorButtonPom } from "@/domains/inspector/ui/atoms/InspectorButton/InspectorButton.pom.playwright";
export { InspectorRowPom } from "@/domains/inspector/ui/atoms/InspectorRow/InspectorRow.pom.playwright";
export { DependencyRowPom } from "@/domains/inspector/ui/molecules/DependencyRow/DependencyRow.pom.playwright";
export { EdgeRowPom } from "@/domains/inspector/ui/molecules/EdgeRow/EdgeRow.pom.playwright";
export { FileRowPom } from "@/domains/inspector/ui/molecules/FileRow/FileRow.pom.playwright";
export { InspectorSectionPom } from "@/domains/inspector/ui/molecules/InspectorSection/InspectorSection.pom.playwright";
export { InspectorLayoutPom } from "@/domains/inspector/ui/templates/InspectorLayout/InspectorLayout.pom.playwright";
export { MapViewPom } from "@/domains/map/modules/MapView/MapView.pom.playwright";
export { MapEdgePom } from "@/domains/map/ui/atoms/MapEdge/MapEdge.pom.playwright";
export { MapNodePom } from "@/domains/map/ui/atoms/MapNode/MapNode.pom.playwright";
export { LayoutStatusPom } from "@/domains/map/ui/molecules/LayoutStatus/LayoutStatus.pom.playwright";
export {
  DraftFieldPom,
  OptionMenuPom,
  Pom,
} from "@boundaries/ui-kit/playwright";
export type {
  PomChildOptions,
  PomOptions,
  PomSearchBase,
} from "@boundaries/ui-kit/playwright";
