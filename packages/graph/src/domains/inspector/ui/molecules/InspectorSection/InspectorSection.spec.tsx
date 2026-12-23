import { renderInRoot } from "@boundaries/ui-kit/testing";

import { InspectorSection } from "./InspectorSection";
import { InspectorSectionPom } from "./InspectorSection.pom";
import type { InspectorSectionProps } from "./InspectorSection.types";

/**
 * Renders a section.
 * @param props What differs from a section with 3 rows.
 * @returns The page object of the section.
 */
function renderSection(
  props: Partial<InspectorSectionProps> = {}
): InspectorSectionPom {
  renderInRoot(
    <InspectorSection label="Used by" total={3} {...props}>
      the rows
    </InspectorSection>
  );
  return new InspectorSectionPom({ name: "Used by" });
}

describe("InspectorSection", () => {
  it("should say what it lists and how many rows it has, and start open", () => {
    // Arrange
    const section = renderSection();

    // Act
    const { label, isOpen, bodyText } = section;

    // Assert
    expect(label).toBe("Used by (3)");
    expect(isOpen).toBe(true);
    expect(bodyText).toBe("the rows");
  });

  it("should not be there when it has no rows", () => {
    // Arrange
    const section = renderSection({ total: 0 });

    // Act
    const { isRendered } = section;

    // Assert
    expect(isRendered).toBe(false);
  });

  it("should close and open again", () => {
    // Arrange
    const section = renderSection();

    // Act
    section.toggle();
    const { hasBody } = section;
    section.toggle();

    // Assert
    expect(hasBody).toBe(false);
    expect(section.bodyText).toBe("the rows");
  });

  it.each([
    ["it is asked to", { startsClosed: true }],
    ["it has more than 100 rows", { total: 101 }],
  ])(
    "should start closed, with its rows out of the page, when %s",
    (_case, props) => {
      // Arrange
      const section = renderSection(props);

      // Act
      const { isOpen, hasBody } = section;
      section.toggle();

      // Assert
      expect(isOpen).toBe(false);
      expect(hasBody).toBe(false);
      expect(section.bodyText).toBe("the rows");
    }
  );

  it("should start open with 100 rows", () => {
    // Arrange
    const section = renderSection({ total: 100 });

    // Act
    const { isOpen } = section;

    // Assert
    expect(isOpen).toBe(true);
  });
});
