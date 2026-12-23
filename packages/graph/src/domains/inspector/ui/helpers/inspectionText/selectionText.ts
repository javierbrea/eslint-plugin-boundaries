import type { Inspection } from "@/domains/inspector/helpers/inspection";
import { getGroupLabel, getGroupText } from "@/shared/ui/helpers/groupText";

/**
 * Says what is selected, for a screen reader. It says no figures, because they change with the filters and with each analysis, and the same selection would be announced again.
 * @param inspection What the inspector tells.
 * @returns The text, such as `Selected: Element type component`.
 */
export function getSelectionText(inspection: Inspection): string {
  if (inspection.kind === "overview") {
    return "Nothing is selected";
  }
  if (inspection.kind === "edge") {
    const { from, to } = inspection;

    return `Selected: dependencies from ${getGroupText(from)} to ${getGroupText(to)}`;
  }
  return `Selected: ${getGroupLabel(inspection.node)}`;
}
