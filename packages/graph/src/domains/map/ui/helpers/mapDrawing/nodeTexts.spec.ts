import type { GraphNode } from "@boundaries/graph-data";

import { createEdge, createNode } from "./mapDrawing.mock";
import {
  getEdgeLabels,
  getMapName,
  getNodeLabel,
  getNodeLook,
  getToggleLabel,
} from "./nodeTexts";

describe("NodeTexts", () => {
  describe("getMapName", () => {
    it.each<[string, Partial<GraphNode>, string]>([
      ["an element type", { key: "ui-atom" }, "ui-atom"],
      [
        "the last part of the path of an element",
        { kind: "element", key: "src/components/Price" },
        "Price",
      ],
      [
        "the last part of the path of a folder",
        { kind: "folder", key: "src/components" },
        "components",
      ],
      [
        "the last part of the path of a file",
        { kind: "file", key: "src/components/Price/price.ts" },
        "price.ts",
      ],
      [
        "an index file with its folder, which tells it from the others",
        { kind: "file", key: "src/components/Price/index.ts" },
        "Price/index.ts",
      ],
      [
        "an index file at the root",
        { kind: "file", key: "index.ts" },
        "index.ts",
      ],
      [
        "a file whose name only starts as the one of an index",
        { kind: "file", key: "src/indexes.ts" },
        "indexes.ts",
      ],
      [
        "the whole name of a module, which is not a path",
        { kind: "external-module", key: "@mui/material", files: [] },
        "@mui/material",
      ],
      [
        "the last part of the path of a module that nothing resolves",
        {
          kind: "unresolved-module",
          key: "src/components/Price/Price.module.css",
          files: [],
        },
        "Price.module.css",
      ],
      [
        "the whole value that an element captures",
        { kind: "captured-value", key: "a/b" },
        "a/b",
      ],
      [
        "the files that have no element",
        { kind: "element", key: null },
        "No element",
      ],
      ["an empty name", { kind: "captured-value", key: "" }, "(empty)"],
      [
        "a name of 24 letters whole",
        { key: "abcdefghijklmnopqrstuvwx" },
        "abcdefghijklmnopqrstuvwx",
      ],
      [
        "a longer name cut",
        { key: "abcdefghijklmnopqrstuvwxy" },
        "abcdefghijklmnopqrstuvw…",
      ],
    ])("should write %s", (_case, changes, expected) => {
      // Arrange
      const node = createNode("a", changes);

      // Act
      const text = getMapName(node);

      // Assert
      expect(text).toBe(expected);
    });
  });

  describe("getNodeLook", () => {
    it.each<[string, Partial<GraphNode>, string]>([
      ["files that have what the graph is grouped by", {}, "files"],
      ["files that lack it", { key: null }, "none"],
      ["one module", { kind: "core-module", files: [] }, "modules"],
      [
        "a group of modules, which has no key",
        { kind: "external-modules", key: null, files: [] },
        "modules",
      ],
      [
        "an element whose only file is not in the project, which is not a module",
        { kind: "element", files: [], childCount: 1, expandable: true },
        "files",
      ],
    ])("should tell %s", (_case, changes, expected) => {
      // Arrange
      const node = createNode("a", changes);

      // Act
      const look = getNodeLook(node);

      // Assert
      expect(look).toBe(expected);
    });
  });

  describe("getNodeLabel", () => {
    it("should say what a node is, its files, its dependencies and that it is closed", () => {
      // Arrange
      const node = createNode("ui-atom", {
        files: ["src/a.ts", "src/b.ts"],
        fanIn: 1200,
        fanOut: 3,
        expandable: true,
        childCount: 2,
      });

      // Act
      const label = getNodeLabel(node);

      // Assert
      expect(label).toBe(
        "Element type ui-atom, 2 files, 1,200 dependencies in, 3 out, collapsed"
      );
    });

    it("should say that a node is open", () => {
      // Arrange
      const node = createNode("ui-atom", {
        fanIn: 1,
        expandable: true,
        expanded: true,
      });

      // Act
      const label = getNodeLabel(node);

      // Assert
      expect(label).toBe(
        "Element type ui-atom, 1 file, 1 dependency in, 0 out, expanded"
      );
    });

    it("should not say whether a node that holds nothing to show is open, and write its whole path", () => {
      // Arrange
      const node = createNode("a", { kind: "file", key: "src/app/index.ts" });

      // Act
      const label = getNodeLabel(node);

      // Assert
      expect(label).toBe(
        "File src/app/index.ts, 1 file, 0 dependencies in, 0 out"
      );
    });

    it.each<[string, Partial<GraphNode>, string]>([
      [
        "a group of modules",
        {
          kind: "external-modules",
          key: null,
          childCount: 5,
          expandable: true,
        },
        "External modules, 5 modules, 0 dependencies in, 0 out, collapsed",
      ],
      [
        "a group with one module",
        {
          kind: "unresolved-modules",
          key: null,
          childCount: 1,
          expandable: true,
        },
        "Unresolved modules, 1 module, 0 dependencies in, 0 out, collapsed",
      ],
      [
        "one module, without counting it",
        { kind: "external-module", key: "react" },
        "External module react, 0 dependencies in, 0 out",
      ],
      [
        "an element whose only file is not in the project, which has no modules",
        {
          kind: "element",
          key: "src/gone",
          childCount: 1,
          expandable: true,
        },
        "Element src/gone, 0 files, 0 dependencies in, 0 out, collapsed",
      ],
    ])("should describe %s", (_case, changes, expected) => {
      // Arrange
      const node = createNode("a", { files: [], ...changes });

      // Act
      const label = getNodeLabel(node);

      // Assert
      expect(label).toBe(expected);
    });

    it.each<[GraphNode["kind"], string]>([
      ["element-type", "Element type"],
      ["element", "Element"],
      ["captured-value", "Captured value"],
      ["file-category", "File category"],
      ["module-origin", "Module origin"],
      ["folder", "Folder"],
      ["file", "File"],
      ["external-module", "External module"],
      ["core-module", "Core module"],
      ["unresolved-module", "Unresolved module"],
    ])("should say what a group of the kind %s is", (kind, expected) => {
      // Arrange
      const node = createNode("a", { kind });

      // Act
      const label = getNodeLabel(node);

      // Assert
      expect(label).toMatch(new RegExp(`^${expected} a, 1 file,`));
    });
  });

  describe("getToggleLabel", () => {
    it("should say what a closed node opens into", () => {
      // Arrange
      const node = createNode("a", {
        kind: "element",
        key: "src/components/Price",
        childCount: 1200,
      });

      // Act
      const label = getToggleLabel(node, false);

      // Assert
      expect(label).toBe("Expand Price into 1,200");
    });

    it("should say that an open node closes", () => {
      // Arrange
      const node = createNode("a", { childCount: 2 });

      // Act
      const label = getToggleLabel(node, true);

      // Assert
      expect(label).toBe("Collapse a");
    });
  });

  describe("getEdgeLabels", () => {
    const nodes = [
      createNode("a", { kind: "folder", key: "src/app" }),
      createNode("b", { key: null }),
    ];

    it("should say how many dependencies go from a node to another, by their whole names", () => {
      // Arrange
      const edges = [
        createEdge("a", "b", { allowed: 1 }),
        createEdge("b", "a", { allowed: 1100, "not-checked": 100 }),
      ];

      // Act
      const labels = getEdgeLabels({ nodes, edges });

      // Assert
      expect([...labels]).toEqual([
        ["a>b", "1 dependency from src/app to No element type"],
        ["b>a", "1,200 dependencies from No element type to src/app"],
      ]);
    });

    it("should say how many of them are disallowed", () => {
      // Arrange
      const edges = [createEdge("a", "b", { allowed: 1, disallowed: 2 })];

      // Act
      const labels = getEdgeLabels({ nodes, edges });

      // Assert
      expect(labels.get("a>b")).toBe(
        "3 dependencies from src/app to No element type, 2 disallowed"
      );
    });
  });
});
