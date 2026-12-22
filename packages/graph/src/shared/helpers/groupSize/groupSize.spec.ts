import type { GraphNode } from "@boundaries/graph-data";

import { getGroupSize } from "./groupSize";
import type { GroupSize } from "./groupSize.types";

/** What the size of a group depends on */
type SizedGroup = Pick<GraphNode, "kind" | "files" | "childCount">;

describe("GroupSize", () => {
  describe("getGroupSize", () => {
    it.each<[string, SizedGroup, GroupSize]>([
      [
        "the files of a group, and not the nodes inside it",
        {
          kind: "element-type",
          files: ["a.ts", "b.ts", "c.ts"],
          childCount: 2,
        },
        { unit: "files", count: 3 },
      ],
      [
        "no file of an element whose only file is not in the project, and not the one inside it",
        { kind: "element", files: [], childCount: 1 },
        { unit: "files", count: 0 },
      ],
      [
        "no file of a file that is not in the project",
        { kind: "file", files: [], childCount: 0 },
        { unit: "files", count: 0 },
      ],
      [
        "the modules of a group of them",
        { kind: "external-modules", files: [], childCount: 5 },
        { unit: "modules", count: 5 },
      ],
      [
        "the modules that nothing resolves",
        { kind: "unresolved-modules", files: [], childCount: 2 },
        { unit: "modules", count: 2 },
      ],
      [
        "one external module",
        { kind: "external-module", files: [], childCount: 0 },
        { unit: "modules", count: 1 },
      ],
      [
        "one core module",
        { kind: "core-module", files: [], childCount: 0 },
        { unit: "modules", count: 1 },
      ],
      [
        "one module that nothing resolves",
        { kind: "unresolved-module", files: [], childCount: 0 },
        { unit: "modules", count: 1 },
      ],
      [
        "the modules of an origin out of the project",
        { kind: "module-origin", files: [], childCount: 3 },
        { unit: "modules", count: 3 },
      ],
      [
        "the files of the origin of the project",
        { kind: "module-origin", files: ["a.ts", "b.ts"], childCount: 1 },
        { unit: "files", count: 2 },
      ],
    ])("should count %s", (_case, group, expected) => {
      // Act
      const size = getGroupSize(group);

      // Assert
      expect(size).toStrictEqual(expected);
    });
  });
});
