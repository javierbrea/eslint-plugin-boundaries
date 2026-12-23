import { renderInRoot } from "@boundaries/ui-kit/testing";

import {
  inspectNodeOf,
  inspectOverview,
} from "@/domains/inspector/helpers/inspection/inspection.mock";

import { EdgeList } from "./EdgeList";
import { EdgeListPom } from "./EdgeList.pom";

const COMPONENT = "element-type:component";

describe("EdgeList", () => {
  it("should have a row for each edge, in order, with both ends", () => {
    // Arrange
    const { dependsOn } = inspectNodeOf(COMPONENT);
    renderInRoot(<EdgeList edges={dependsOn} onSelect={jest.fn()} />);

    // Act
    const { rows } = new EdgeListPom();

    // Assert
    expect(rows.map(({ texts }) => texts)).toStrictEqual([
      ["component → module", "1 of 1"],
      ["component → helper", "1"],
      ["component → External modules", "1"],
    ]);
  });

  it("should say only the other end of the edges of a node", () => {
    // Arrange
    const { usedBy } = inspectNodeOf(COMPONENT);
    renderInRoot(
      <EdgeList edges={usedBy} nodeId={COMPONENT} onSelect={jest.fn()} />
    );

    // Act
    const { rows } = new EdgeListPom();

    // Assert
    expect(rows.map(({ texts }) => texts)).toStrictEqual([
      ["helper", "1 of 1"],
      ["module", "2"],
    ]);
  });

  it("should say that pairs go in both directions", () => {
    // Arrange
    const { pairs } = inspectOverview();
    renderInRoot(<EdgeList edges={pairs} arePairs onSelect={jest.fn()} />);

    // Act
    const { rows } = new EdgeListPom();

    // Assert
    expect(rows.map(({ texts }) => texts)).toStrictEqual([
      ["component ↔ module", "1 of 3"],
      ["helper ↔ component", "1 of 2"],
    ]);
  });

  it("should select the edge of the row that is pressed", () => {
    // Arrange
    const onSelect = jest.fn();
    const { dependsOn } = inspectNodeOf(COMPONENT);
    renderInRoot(<EdgeList edges={dependsOn} onSelect={onSelect} />);

    // Act
    new EdgeListPom().row("helper").press();

    // Assert
    expect(onSelect.mock.calls).toStrictEqual([
      [{ kind: "edge", id: "element-type:component|element-type:helper" }],
    ]);
  });
});
