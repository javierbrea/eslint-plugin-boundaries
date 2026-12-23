import { renderInRoot } from "@boundaries/ui-kit/testing";

import { inspectEdgeOf } from "@/domains/inspector/helpers/inspection/inspection.mock";
import type { InspectionChanges } from "@/domains/inspector/helpers/inspection/inspection.mock";

import { EdgeDetails } from "./EdgeDetails";
import { EdgeDetailsPom } from "./EdgeDetails.pom";
import type { EdgeDetailsProps } from "./EdgeDetails.types";

const COMPONENT_TO_MODULE = "element-type:component|element-type:module";
const APP_TO_MODULE = "element-type:app|element-type:module";

/** What a spec gets from the details it renders */
type Page = {
  /** The page object of the details */
  readonly details: EdgeDetailsPom;
  /** The spy of `onSelect` */
  readonly onSelect: jest.Mock;
};

/**
 * Renders the details of an edge.
 * @param id The id of the edge.
 * @param changes What is inspected, when it is not the small project.
 * @param onOpen Called with what the user asks to open.
 * @returns The page object of the details and its spy.
 */
function renderDetails(
  id: string,
  changes?: InspectionChanges,
  onOpen?: EdgeDetailsProps["onOpen"]
): Page {
  const onSelect = jest.fn();

  renderInRoot(
    <EdgeDetails
      inspection={inspectEdgeOf(id, changes)}
      onSelect={onSelect}
      onOpen={onOpen}
    />
  );
  return { details: new EdgeDetailsPom(), onSelect };
}

describe("EdgeDetails", () => {
  it("should say its ends", () => {
    // Arrange
    const { details } = renderDetails(COMPONENT_TO_MODULE);

    // Act
    const { titleTexts } = details;

    // Assert
    expect(titleTexts).toStrictEqual(["Dependencies", "component → module"]);
  });

  it("should say how many dependencies it has, and how many are allowed and disallowed", () => {
    // Arrange
    const { details } = renderDetails(APP_TO_MODULE);

    // Act
    const { figures } = details.figures;

    // Assert
    expect(figures).toStrictEqual({
      Total: "2",
      Allowed: "2",
      Disallowed: "0",
    });
  });

  it("should color the figure of the disallowed ones, and no other", () => {
    // Arrange
    const { details } = renderDetails(COMPONENT_TO_MODULE);

    // Act
    const colors = ["Total", "Disallowed"].map((label) =>
      details.figures.colorOf(label)
    );

    // Assert
    expect(colors[0]).not.toMatch(/--jsb-bad/);
    expect(colors[1]).toMatch(/--jsb-bad/);
  });

  it("should have every dependency of the edge", () => {
    // Arrange
    const { details } = renderDetails(APP_TO_MODULE);

    // Act
    const { rows } = details.list;

    // Assert
    expect(rows.map(({ texts }) => texts)).toStrictEqual([
      ["src/app/index.ts", "policy 0", "→ ../modules/auth"],
      ["src/app/index.ts", "policy 0", "→ ../modules/cart"],
    ]);
    expect(rows.map(({ isButton }) => isButton)).toStrictEqual([false, false]);
  });

  it("should open the dependency of the row that is pressed", () => {
    // Arrange
    const onOpen = jest.fn();
    const { details } = renderDetails(APP_TO_MODULE, {}, onOpen);

    // Act
    details.list.row("../modules/cart").press();

    // Assert
    expect(onOpen.mock.calls).toStrictEqual([
      [{ kind: "dependency", ref: { path: "src/app/index.ts", index: 1 } }],
    ]);
  });

  it("should select each of its ends, and the edge in the other direction", () => {
    // Arrange
    const { details, onSelect } = renderDetails(COMPONENT_TO_MODULE);

    // Act
    details.end("component").press();
    details.end("module").press();
    details.opposite.press();

    // Assert
    expect(details.actionLabels).toStrictEqual([
      "Select component",
      "Select module",
      "Opposite direction (2)",
    ]);
    expect(onSelect.mock.calls).toStrictEqual([
      [{ kind: "node", id: "element-type:component" }],
      [{ kind: "node", id: "element-type:module" }],
      [{ kind: "edge", id: "element-type:module|element-type:component" }],
    ]);
  });

  it("should have no button for the other direction when nothing goes that way", () => {
    // Arrange
    const { details } = renderDetails(APP_TO_MODULE);

    // Act
    const { actionLabels } = details;

    // Assert
    expect(actionLabels).toStrictEqual(["Select app", "Select module"]);
  });

  it("should shorten the path of an end in its button, with the whole one in the tooltip", () => {
    // Arrange
    const { details } = renderDetails(
      "element-type:component>element:src/components/Price|element-type:helper",
      { options: { expanded: ["element-type:component"] } }
    );

    // Act
    const { label, title } = details.end("Price");

    // Assert
    expect(label).toBe("Price");
    expect(title).toBe("src/components/Price");
  });
});
