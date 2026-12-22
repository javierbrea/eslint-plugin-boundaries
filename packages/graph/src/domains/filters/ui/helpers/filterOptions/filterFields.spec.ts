import type { GraphOptions } from "@boundaries/graph-data";

import { getFilterFields } from "./filterFields";
import type { FilterField } from "./filterOptions.types";

/**
 * Gets the two fields.
 * @param options The options of the graph.
 * @returns The field with the minimum of dependencies and the one with the glob.
 */
function getFields(options: GraphOptions = {}): {
  minWeight: FilterField;
  path: FilterField;
} {
  const [minWeight, path] = getFilterFields(options);

  return { minWeight, path };
}

describe("filterFields", () => {
  it("should list the minimum of dependencies and then the path", () => {
    // Act
    const labels = getFilterFields({}).map(({ label }) => label);

    // Assert
    expect(labels).toEqual(["Min. dependencies", "Path"]);
  });

  describe("the minimum of dependencies", () => {
    it.each<[string, GraphOptions, string, boolean]>([
      ["1 and nothing set by default", {}, "1", false],
      ["the one in force", { minWeight: 12 }, "12", true],
    ])("should show %s", (_case, options, value, isHighlighted) => {
      // Act
      const { minWeight } = getFields(options);

      // Assert
      expect(minWeight).toMatchObject({
        filter: "minWeight",
        type: "number",
        value,
        min: 1,
        isHighlighted,
      });
    });

    it.each([
      ["1", "1"],
      ["25", "25"],
      ["007", "7"],
      ["1e2", "100"],
    ])("should read %j as %j", (text, value) => {
      // Act
      const { minWeight } = getFields();

      // Assert
      expect(minWeight.read(text)).toBe(value);
    });

    it.each(["", " ", "0", "-3", "1.5", "two", "1e30"])(
      "should not read %j, which is not a whole number from 1",
      (text) => {
        // Act
        const { minWeight } = getFields();

        // Assert
        expect(minWeight.read(text)).toBeNull();
      }
    );

    it("should set the option, and remove it with 1", () => {
      // Arrange
      const options: GraphOptions = { pathGlob: "src/**", minWeight: 2 };
      const { minWeight } = getFields(options);

      // Act
      const set = minWeight.change("5")(options);
      const removed = minWeight.change("1")(options);

      // Assert
      expect(set).toStrictEqual({ pathGlob: "src/**", minWeight: 5 });
      expect(removed).toStrictEqual({ pathGlob: "src/**" });
    });
  });

  describe("the path", () => {
    it.each<[string, GraphOptions, string, boolean]>([
      ["an empty field by default", {}, "", false],
      ["the glob in force", { pathGlob: "src/**" }, "src/**", true],
    ])("should show %s", (_case, options, value, isHighlighted) => {
      // Act
      const { path } = getFields(options);

      // Assert
      expect(path).toMatchObject({
        filter: "pathGlob",
        type: "text",
        value,
        placeholder: "src/domains/session/**",
        isHighlighted,
      });
    });

    it("should take far fewer characters than the 65,536 that picomatch takes", () => {
      // Act
      const { path } = getFields();

      // Assert
      expect(path.maxLength).toBe(1000);
    });

    it.each([
      ["src/**", "src/**"],
      [" src/** ", "src/**"],
      ["", ""],
      ["  ", ""],
    ])("should read %j as %j", (text, value) => {
      // Act
      const { path } = getFields();

      // Assert
      expect(path.read(text)).toBe(value);
    });

    it("should set the option, and remove it with an empty glob", () => {
      // Arrange
      const options: GraphOptions = { pathGlob: "src/**", minWeight: 2 };
      const { path } = getFields(options);

      // Act
      const set = path.change("test/**")(options);
      const removed = path.change("")(options);

      // Assert
      expect(set).toStrictEqual({ pathGlob: "test/**", minWeight: 2 });
      expect(removed).toStrictEqual({ minWeight: 2 });
    });
  });

  describe("the help", () => {
    it("should say what the graph does with each value", () => {
      // Act
      const { minWeight, path } = getFields();

      // Assert
      expect(minWeight.help).toBe(
        "Hides the edges with fewer dependencies than this number, but never an edge with a disallowed one."
      );
      expect(path.help).toBe(
        "Keeps the files whose whole path matches this glob: src/domains/session matches nothing, and src/domains/session/** matches everything in that folder."
      );
    });
  });
});
