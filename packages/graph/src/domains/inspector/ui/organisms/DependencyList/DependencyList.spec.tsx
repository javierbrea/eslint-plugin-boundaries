import { renderInRoot } from "@boundaries/ui-kit/testing";

import {
  ODD_ANALYSIS,
  inspectEdgeOf,
  inspectNodeOf,
} from "@/domains/inspector/helpers/inspection/inspection.mock";

import { DependencyList } from "./DependencyList";
import { DependencyListPom } from "./DependencyList.pom";

describe("DependencyList", () => {
  it("should have a row for each dependency, in order", () => {
    // Arrange
    const { inside } = inspectNodeOf("element-type:module");
    renderInRoot(<DependencyList dependencies={inside} />);

    // Act
    const { rows } = new DependencyListPom();

    // Assert
    expect(rows.map(({ texts }) => texts)).toStrictEqual([
      ["src/modules/auth/index.ts", "policy 1", "→ ../cart"],
      ["src/modules/cart/index.ts", "policy 1", "→ ../auth"],
      ["src/modules/cart/index.ts", "no policy", "→ ./total"],
    ]);
  });

  it("should open the dependency of the row that is pressed, also when another one of the file imports the same", () => {
    // Arrange
    const onOpen = jest.fn();
    const { dependencies } = inspectEdgeOf(
      "element-type:helper|external-modules",
      { analysis: ODD_ANALYSIS }
    );
    renderInRoot(
      <DependencyList dependencies={dependencies} onOpen={onOpen} />
    );
    const { rows } = new DependencyListPom();

    // Act
    rows.forEach((row) => row.press());

    // Assert
    expect(onOpen.mock.calls).toStrictEqual([
      [
        {
          kind: "dependency",
          ref: { path: "src/helpers/format/index.ts", index: 1 },
        },
      ],
      [
        {
          kind: "dependency",
          ref: { path: "src/helpers/format/index.ts", index: 2 },
        },
      ],
    ]);
  });

  it("should have no buttons when nothing can be opened", () => {
    // Arrange
    const { inside } = inspectNodeOf("element-type:module");
    renderInRoot(<DependencyList dependencies={inside} />);

    // Act
    const { rows } = new DependencyListPom();

    // Assert
    expect(rows.map(({ isButton }) => isButton)).toStrictEqual([
      false,
      false,
      false,
    ]);
  });
});
