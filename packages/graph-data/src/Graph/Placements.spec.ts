import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import type { ProjectDependency } from "@boundaries/analysis";

import { readEndpoints } from "../Endpoints";
import type { Endpoint } from "../Endpoints";

import type { GraphOptions } from "./Graph.types";
import { createPlacer } from "./Placements";

const FORMAT = "src/helpers/format/index.js";
/** Another file of the element of `FORMAT` */
const FORMAT_SPEC = "src/helpers/format/index.spec.js";
/** A file of another element of the type of `FORMAT` */
const PARSE = "src/helpers/parse/index.js";

const HELPERS = "element-type:helper";
const FORMAT_ELEMENT = "element-type:helper>element:src/helpers/format";
const FORMAT_FILE =
  "element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js";

/** The only external module of the project */
const REACT: ProjectDependency = {
  from: FORMAT,
  target: { kind: "external", name: "react" },
  syntax: "import",
  importKind: "value",
  specifiers: [],
  source: "react",
};

describe("Placements", () => {
  describe("createPlacer", () => {
    let format: Endpoint;
    let formatSpec: Endpoint;
    let parse: Endpoint;
    let react: Endpoint;

    beforeEach(() => {
      const { files, links } = readEndpoints(
        evaluateProject(
          analyzeConfig({
            settings: {
              "boundaries/elements": [{ type: "helper", pattern: "helpers/*" }],
            },
            rules: {},
          }),
          { files: [FORMAT, FORMAT_SPEC, PARSE], dependencies: [REACT] }
        )
      );
      [format, formatSpec, parse] = files;
      react = links[0].to;
    });

    it("should draw an endpoint in its first level when nothing is expanded, in a node that holds nothing yet", () => {
      // Arrange
      const place = createPlacer({});

      // Act
      const placement = place(format);

      // Assert
      expect(placement).toStrictEqual({
        id: HELPERS,
        levels: [
          { id: HELPERS, kind: "element-type", key: "helper" },
          { id: FORMAT_ELEMENT, kind: "element", key: "src/helpers/format" },
          { id: FORMAT_FILE, kind: "file", key: FORMAT },
        ],
        nodes: [
          {
            id: HELPERS,
            kind: "element-type",
            key: "helper",
            parent: null,
            depth: 0,
            expanded: false,
            files: [],
            children: new Set(),
            inside: {
              dependencies: [],
              verdicts: {
                allowed: 0,
                disallowed: 0,
                "not-checked": 0,
                "not-evaluated": 0,
              },
            },
            fanIn: 0,
            fanOut: 0,
          },
        ],
      });
    });

    it.each<
      [string, readonly string[], readonly (readonly [string, boolean])[]]
    >([
      [
        "in the second level when the first one is expanded",
        [HELPERS],
        [
          [HELPERS, true],
          [FORMAT_ELEMENT, false],
        ],
      ],
      [
        "as itself when every level that contains it is expanded",
        [HELPERS, FORMAT_ELEMENT],
        [
          [HELPERS, true],
          [FORMAT_ELEMENT, true],
          [FORMAT_FILE, false],
        ],
      ],
      [
        "as itself when it is expanded too, because it has nothing to expand",
        [HELPERS, FORMAT_ELEMENT, FORMAT_FILE],
        [
          [HELPERS, true],
          [FORMAT_ELEMENT, true],
          [FORMAT_FILE, false],
        ],
      ],
      [
        "in the first level when only deeper ones are expanded",
        [FORMAT_ELEMENT, FORMAT_FILE],
        [[HELPERS, false]],
      ],
    ])("should draw an endpoint %s", (_title, expanded, expected) => {
      // Arrange
      const place = createPlacer({ expanded });

      // Act
      const { id, levels, nodes } = place(format);

      // Assert
      expect(nodes.map((node) => [node.id, node.expanded])).toStrictEqual(
        expected
      );
      expect(id).toBe(nodes[nodes.length - 1].id);
      expect(levels).toHaveLength(3);
    });

    it("should give each node its depth and the id of the one that contains it", () => {
      // Arrange
      const place = createPlacer({ expanded: [HELPERS, FORMAT_ELEMENT] });

      // Act
      const { nodes } = place(format);

      // Assert
      expect(nodes.map(({ depth, parent }) => [depth, parent])).toStrictEqual([
        [0, null],
        [1, HELPERS],
        [2, FORMAT_ELEMENT],
      ]);
    });

    it("should give the same placement every time it receives the same endpoint", () => {
      // Arrange
      const place = createPlacer({});
      const placement = place(format);

      // Act
      const again = place(format);

      // Assert
      expect(again).toBe(placement);
    });

    it("should give the same node to the endpoints that share it, and another one to the rest", () => {
      // Arrange
      const place = createPlacer({ expanded: [HELPERS] });

      // Act
      const placements = [format, formatSpec, parse].map(place);
      const [ofFormat, ofFormatSpec, ofParse] = placements.map(
        ({ nodes }) => nodes
      );

      // Assert
      expect(ofFormatSpec[0]).toBe(ofFormat[0]);
      expect(ofFormatSpec[1]).toBe(ofFormat[1]);
      expect(ofParse[0]).toBe(ofFormat[0]);
      expect(ofParse[1].id).toBe(
        "element-type:helper>element:src/helpers/parse"
      );
    });

    it("should not share the nodes with another placer", () => {
      // Arrange
      const [node] = createPlacer({})(format).nodes;
      node.files.push(FORMAT);

      // Act
      const [other] = createPlacer({})(format).nodes;

      // Assert
      expect(other.id).toBe(node.id);
      expect(other.files).toStrictEqual([]);
    });

    it("should group the files by what the options say", () => {
      // Arrange
      const place = createPlacer({ groupBy: { kind: "folder", depth: 1 } });

      // Act
      const { id } = place(format);

      // Assert
      expect(id).toBe("folder:src");
    });

    it.each<[GraphOptions["externals"], string]>([
      [undefined, "external-modules"],
      ["grouped", "external-modules"],
      ["by-module", "external-module:react"],
    ])(
      "should draw an external module, when the externals are %s, in the node %s",
      (externals, expected) => {
        // Arrange
        const place = createPlacer({ externals });

        // Act
        const { id } = place(react);

        // Assert
        expect(id).toBe(expected);
      }
    );
  });
});
