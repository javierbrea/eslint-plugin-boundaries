import { formatCount, formatNumber } from "./formatCount";

describe("FormatCount", () => {
  describe("formatNumber", () => {
    it.each([
      [0, "0"],
      [999, "999"],
      [2740, "2,740"],
      [1234567, "1,234,567"],
    ])("should write %i as %s", (value, expected) => {
      // Act
      const text = formatNumber(value);

      // Assert
      expect(text).toBe(expected);
    });
  });

  describe("formatCount", () => {
    it("should use the singular for one", () => {
      // Act
      const text = formatCount(1, "policy", "policies");

      // Assert
      expect(text).toBe("1 policy");
    });

    it.each([
      [0, "0 policies"],
      [2, "2 policies"],
      [2740, "2,740 policies"],
    ])("should use the plural for %i", (count, expected) => {
      // Act
      const text = formatCount(count, "policy", "policies");

      // Assert
      expect(text).toBe(expected);
    });
  });
});
