import { renderInRoot } from "@boundaries/ui-kit/testing";

import type { InspectedEdge } from "@/domains/inspector/helpers/inspection";
import {
  inspectNodeOf,
  inspectOverview,
} from "@/domains/inspector/helpers/inspection/inspection.mock";

import { EdgeRow } from "./EdgeRow";
import { EdgeRowPom } from "./EdgeRow.pom";
import type { EdgeRowProps } from "./EdgeRow.types";

const COMPONENT = "element-type:component";

/** From components to modules: disallowed; to helpers: in both directions; to external modules: not checked */
const { dependsOn: COMPONENT_EDGES } = inspectNodeOf(COMPONENT);
const [DISALLOWED, MUTUAL, UNDECIDED] = COMPONENT_EDGES;
/** From the app to modules, allowed in one direction */
const [ALLOWED] = inspectNodeOf("element-type:app").dependsOn;

/**
 * Renders the row of an edge.
 * @param edge The edge.
 * @param props What differs from the row of an edge in the list of the project.
 * @returns The page object of the row.
 */
function renderRow(
  edge: InspectedEdge,
  props: Partial<EdgeRowProps> = {}
): EdgeRowPom {
  renderInRoot(<EdgeRow edge={edge} onSelect={jest.fn()} {...props} />);
  return new EdgeRowPom();
}

describe("EdgeRow", () => {
  it.each<[string, InspectedEdge, string, string, string]>([
    ["allowed", ALLOWED, "Allowed", "solid", "var(--jsb-ok)"],
    [
      "in both directions",
      MUTUAL,
      "In both directions",
      "solid",
      "var(--jsb-warn)",
    ],
    ["disallowed", DISALLOWED, "Some disallowed", "dashed", "var(--jsb-bad)"],
    [
      "not checked",
      UNDECIDED,
      "Not checked or not evaluated",
      "solid",
      "var(--jsb-faint)",
    ],
  ])(
    "should start with the line of an edge that is %s",
    (_case, edge, label, style, color) => {
      // Arrange
      const { line } = renderRow(edge);

      // Assert
      expect(line.label).toBe(label);
      expect(line.line).toStrictEqual({ style, color });
    }
  );

  it("should say both ends and how many dependencies it has", () => {
    // Arrange
    const row = renderRow(ALLOWED);

    // Act
    const { texts } = row;

    // Assert
    expect(texts).toStrictEqual(["app → module", "2"]);
  });

  it("should say how many of them are disallowed, in the color of that verdict", () => {
    // Arrange
    const edge = { ...DISALLOWED, disallowed: 3, total: 1008 };
    const row = renderRow(edge);

    // Act
    const { texts, detailColor } = row;

    // Assert
    expect(texts).toStrictEqual(["component → module", "3 of 1,008"]);
    expect(detailColor).toMatch(/--jsb-bad/);
  });

  it("should say only the other end in the list of a node", () => {
    // Arrange
    const row = renderRow(MUTUAL, { nodeId: COMPONENT });

    // Act
    const { texts } = row;

    // Assert
    expect(texts).toStrictEqual(["helper", "1"]);
  });

  it("should say that a pair goes in both directions", () => {
    // Arrange
    const [pair] = inspectOverview().pairs;
    const row = renderRow(pair, { isPair: true });

    // Act
    const { texts } = row;

    // Assert
    expect(texts).toStrictEqual(["component ↔ module", "1 of 3"]);
  });

  it("should shorten the paths of its ends, with the whole ones in the tooltip", () => {
    // Arrange
    const { usedBy } = inspectNodeOf(COMPONENT, {
      options: { expanded: [COMPONENT] },
    });
    const row = renderRow(usedBy[0]);

    // Act
    const { texts, titles } = row;

    // Assert
    expect(texts[0]).toBe("helper → Price");
    expect(titles[0]).toBe("helper → src/components/Price");
  });

  it("should select the edge when it is pressed", () => {
    // Arrange
    const onSelect = jest.fn();
    const row = renderRow(ALLOWED, { onSelect });

    // Act
    row.press();

    // Assert
    expect(row.isButton).toBe(true);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
