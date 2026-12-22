import type { ProjectAnalysis } from "@boundaries/analysis";
import { renderInRoot } from "@boundaries/ui-kit/testing";

import {
  ODD_ANALYSIS,
  inspectEdgeOf,
} from "@/domains/inspector/helpers/inspection/inspection.mock";
import { SMALL_ANALYSIS } from "@/shared/testing/analyses";

import { DependencyRow } from "./DependencyRow";
import { DependencyRowPom } from "./DependencyRow.pom";

const COMPONENT_TO_MODULE = "element-type:component|element-type:module";
const COMPONENT_TO_HELPER = "element-type:component|element-type:helper";
const COMPONENT_TO_EXTERNAL = "element-type:component|external-modules";
const HELPER_TO_COMPONENT = "element-type:helper|element-type:component";

/**
 * Renders the row of the first dependency of an edge.
 * @param edgeId The id of the edge.
 * @param analysis The analysis of the project.
 * @param onOpen Called when the user asks to open it.
 * @returns The page object of the row.
 */
function renderRow(
  edgeId: string,
  analysis: ProjectAnalysis = SMALL_ANALYSIS,
  onOpen?: () => void
): DependencyRowPom {
  const [dependency] = inspectEdgeOf(edgeId, { analysis }).dependencies;

  renderInRoot(<DependencyRow dependency={dependency} onOpen={onOpen} />);
  return new DependencyRowPom();
}

describe("DependencyRow", () => {
  it.each([
    [
      "allowed by a policy with no name",
      COMPONENT_TO_HELPER,
      SMALL_ANALYSIS,
      "Allowed",
      ["src/components/Price/index.ts", "policy 2", "→ ../../helpers/format"],
    ],
    [
      "allowed by a policy with a name",
      COMPONENT_TO_HELPER,
      ODD_ANALYSIS,
      "Allowed",
      [
        "src/components/Price/index.ts",
        "components use helpers",
        "→ ../../helpers/format",
      ],
    ],
    [
      "disallowed by the default",
      COMPONENT_TO_MODULE,
      SMALL_ANALYSIS,
      "Disallowed",
      ["src/components/Button/index.ts", "default", "→ ../../modules/cart"],
    ],
    [
      "disallowed by a policy that the analysis does not know, because its custom message failed to render",
      HELPER_TO_COMPONENT,
      ODD_ANALYSIS,
      "Disallowed",
      [
        "src/helpers/format/index.ts",
        "custom message",
        "→ ../../components/Price",
      ],
    ],
    [
      "that is not checked",
      COMPONENT_TO_EXTERNAL,
      SMALL_ANALYSIS,
      "Not checked",
      ["src/components/Price/index.ts", "no policy", "→ react"],
    ],
  ])(
    "should say the verdict, the file, the policy and what it imports, of a dependency %s",
    (_case, edgeId, analysis, verdict, expected) => {
      // Arrange
      const row = renderRow(edgeId, analysis);

      // Act
      const { icon, texts } = row;

      // Assert
      expect(icon.isImageNamed(verdict)).toBe(true);
      expect(texts).toStrictEqual(expected);
    }
  );

  it("should keep whole the end of the path of the file when it does not fit", () => {
    // Arrange
    const row = renderRow(COMPONENT_TO_HELPER);

    // Act
    const { pathCut, titles } = row;

    // Assert
    expect(pathCut?.end).toBe("Price/index.ts");
    expect(titles[0]).toBe("src/components/Price/index.ts");
  });

  it("should have the whole name of the policy in its tooltip, because a long one does not fit", () => {
    // Arrange
    const row = renderRow(COMPONENT_TO_HELPER, ODD_ANALYSIS);

    // Act
    const { titles } = row;

    // Assert
    expect(titles[1]).toBe("components use helpers");
  });

  it.each([
    ["allowed", COMPONENT_TO_HELPER, "--jsb-ok", "--jsb-ok"],
    ["disallowed", COMPONENT_TO_MODULE, "--jsb-bad", "--jsb-bad"],
    ["not checked", COMPONENT_TO_EXTERNAL, "--jsb-faint", "--jsb-muted"],
  ])(
    "should have the color of the verdict when it is %s",
    (_case, edgeId, icon, policy) => {
      // Arrange
      const row = renderRow(edgeId);

      // Act
      const { colors } = row;

      // Assert
      expect(colors).toStrictEqual({
        icon: expect.stringContaining(icon),
        policy: expect.stringContaining(policy),
      });
    }
  );

  it("should give the message of the rule when it is disallowed, and only then", () => {
    // Arrange
    const disallowed = renderRow(COMPONENT_TO_MODULE);
    const { hint } = disallowed;

    // Act
    renderRow(COMPONENT_TO_HELPER);
    const allowed = new DependencyRowPom({ index: 1 });

    // Assert
    expect(hint).toMatch(/There is no policy allowing/);
    expect(allowed.hint).toBeNull();
  });

  it("should be text when it cannot be opened", () => {
    // Arrange
    const row = renderRow(COMPONENT_TO_MODULE);

    // Act
    const { isButton } = row;

    // Assert
    expect(isButton).toBe(false);
  });

  it("should ask to open the dependency when it is pressed", () => {
    // Arrange
    const onOpen = jest.fn();
    const row = renderRow(COMPONENT_TO_MODULE, SMALL_ANALYSIS, onOpen);

    // Act
    row.press();

    // Assert
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
