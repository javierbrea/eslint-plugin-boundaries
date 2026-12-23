import {
  inspectEdgeOf,
  inspectNodeOf,
  inspectOverview,
} from "@/domains/inspector/helpers/inspection/inspection.mock";

import { getSelectionText } from "./selectionText";

describe("SelectionText", () => {
  describe("getSelectionText", () => {
    it("should say that nothing is selected", () => {
      // Act
      const text = getSelectionText(inspectOverview());

      // Assert
      expect(text).toBe("Nothing is selected");
    });

    it.each([
      ["element-type:component", "Selected: Element type component"],
      ["element-type", "Selected: No element type"],
      ["external-modules", "Selected: External modules"],
    ])("should say that the node %s is selected", (id, expected) => {
      // Act
      const text = getSelectionText(inspectNodeOf(id));

      // Assert
      expect(text).toBe(expected);
    });

    it("should say that an edge is selected, with its ends", () => {
      // Act
      const text = getSelectionText(
        inspectEdgeOf("element-type:component|external-modules")
      );

      // Assert
      expect(text).toBe(
        "Selected: dependencies from component to External modules"
      );
    });

    it("should say the same of a node that is opened, so that it is not announced again", () => {
      // Act
      const before = getSelectionText(inspectNodeOf("element-type:component"));
      const after = getSelectionText(
        inspectNodeOf("element-type:component", {
          options: { expanded: ["element-type:component"] },
        })
      );

      // Assert
      expect(after).toBe(before);
    });
  });
});
