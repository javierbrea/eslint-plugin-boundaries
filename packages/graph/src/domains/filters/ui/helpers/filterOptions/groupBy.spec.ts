import type { GraphGroupBy } from "@boundaries/graph-data";

import { getGroupById, getGroupByOptions, readGroupById } from "./groupBy";

const PLAIN_GROUPS: readonly GraphGroupBy[] = [
  { kind: "element-type" },
  { kind: "element" },
  { kind: "file-category" },
  { kind: "module-origin" },
  { kind: "folder" },
];

describe("groupBy", () => {
  describe("getGroupByOptions", () => {
    it("should list the ways of grouping, with one per captured key after the ones about elements", () => {
      // Act
      const options = getGroupByOptions(["domain", "component"]);

      // Assert
      expect(options.map(({ label }) => label)).toEqual([
        "element type",
        "element",
        "captured “domain”",
        "captured “component”",
        "file category",
        "module origin",
        "folder",
      ]);
    });

    it("should give each option another id, also when a key is called as a way of grouping", () => {
      // Act
      const ids = getGroupByOptions([
        "element",
        "folder",
        "captured-value",
      ]).map(({ id }) => id);

      // Assert
      expect(new Set(ids).size).toBe(8);
    });
  });

  describe("getGroupById and readGroupById", () => {
    it.each(PLAIN_GROUPS)("should turn %j into an id and back", (groupBy) => {
      // Act
      const id = getGroupById(groupBy);

      // Assert
      expect(readGroupById(id)).toStrictEqual(groupBy);
    });

    it.each([
      "domain",
      "",
      " ",
      "a:b",
      ":",
      "captured-value:domain",
      "element",
      "element-type",
      "“ñ” 🎉",
      "line\nbreak",
      "__proto__",
    ])("should turn the captured key %j into an id and back", (key) => {
      // Act
      const id = getGroupById({ kind: "captured-value", key });

      // Assert
      expect(readGroupById(id)).toStrictEqual({ kind: "captured-value", key });
    });

    it("should be the element type when nothing is chosen", () => {
      // Act
      const id = getGroupById();

      // Assert
      expect(readGroupById(id)).toStrictEqual({ kind: "element-type" });
    });

    it("should find the option of a folder that is cut to another depth", () => {
      // Act
      const id = getGroupById({ kind: "folder", depth: 3 });

      // Assert
      expect(
        getGroupByOptions([]).find((option) => option.id === id)?.label
      ).toBe("folder");
    });
  });
});
