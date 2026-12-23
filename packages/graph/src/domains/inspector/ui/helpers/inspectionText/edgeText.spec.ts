import { inspectEdgeOf } from "@/domains/inspector/helpers/inspection/inspection.mock";

import { getEdgeTexts } from "./edgeText";

const PRICE = "element-type:component>element:src/components/Price";

/** An edge from an element to a group with a type */
const EDGE = inspectEdgeOf(`${PRICE}|element-type:helper`, {
  options: { expanded: ["element-type:component"] },
});

describe("EdgeText", () => {
  describe("getEdgeTexts", () => {
    it("should name both ends, short and whole", () => {
      // Act
      const texts = getEdgeTexts(EDGE);

      // Assert
      expect(texts).toStrictEqual({
        short: "Price → helper",
        full: "src/components/Price → helper",
      });
    });

    it("should name a pair as something in both directions", () => {
      // Act
      const { short } = getEdgeTexts(EDGE, { isPair: true });

      // Assert
      expect(short).toBe("Price ↔ helper");
    });

    it.each([
      ["the one that has the dependencies", PRICE, "helper"],
      ["the one that they point to", "element-type:helper", "Price"],
    ])(
      "should name only the other end in the list of a node that is %s",
      (_case, nodeId, expected) => {
        // Act
        const { short } = getEdgeTexts(EDGE, { nodeId });

        // Assert
        expect(short).toBe(expected);
      }
    );

    it("should name both ends in the list of a node that is neither, as an expanded one", () => {
      // Act
      const { short } = getEdgeTexts(EDGE, {
        nodeId: "element-type:component",
      });

      // Assert
      expect(short).toBe("Price → helper");
    });
  });
});
