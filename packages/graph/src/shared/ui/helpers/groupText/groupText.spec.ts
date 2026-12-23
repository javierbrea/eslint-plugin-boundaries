import type { ProjectGroupKind } from "@boundaries/graph-data";

import {
  getGroupKindText,
  getGroupLabel,
  getGroupText,
  getShortName,
} from "./groupText";

describe("GroupText", () => {
  describe("getGroupText", () => {
    it.each<[ProjectGroupKind, string]>([
      ["element-type", "component"],
      ["element", "src/components/Price"],
      ["external-module", "react"],
    ])("should name a group of the kind %s by its key", (kind, key) => {
      // Act
      const text = getGroupText({ kind, key });

      // Assert
      expect(text).toBe(key);
    });

    it.each<[ProjectGroupKind, string]>([
      ["element-type", "No element type"],
      ["element", "No element"],
      ["captured-value", "No value"],
      ["file-category", "No category"],
      ["external-modules", "External modules"],
      ["unresolved-modules", "Unresolved modules"],
    ])(
      "should name a group of the kind %s with no key: %s",
      (kind, expected) => {
        // Act
        const text = getGroupText({ kind, key: null });

        // Assert
        expect(text).toBe(expected);
      }
    );

    it("should name a group whose value is an empty text, which is not the one of the files with no value", () => {
      // Act
      const text = getGroupText({ kind: "captured-value", key: "" });

      // Assert
      expect(text).toBe("(empty)");
    });
  });

  describe("getGroupKindText", () => {
    it.each<[ProjectGroupKind, string, string, string]>([
      ["element-type", "component", "Element type", "component"],
      ["element", "src/components/Price", "Element", "src/components/Price"],
      ["captured-value", "auth", "Captured value", "auth"],
      ["captured-value", "", "Captured value", "(empty)"],
      ["file-category", "test", "File category", "test"],
      ["module-origin", "local", "Module origin", "local"],
      ["folder", "src/components", "Folder", "src/components"],
      ["file", "src/app/index.ts", "File", "src/app/index.ts"],
      ["external-module", "react", "External module", "react"],
      ["core-module", "node:fs", "Core module", "node:fs"],
      ["unresolved-module", "src/gone", "Unresolved module", "src/gone"],
    ])(
      "should say what a group of the kind %s with the key %j is, apart from its whole name",
      (kind, key, expectedKind, expectedName) => {
        // Act
        const texts = [
          getGroupKindText({ kind, key }),
          getGroupText({ kind, key }),
        ];

        // Assert
        expect(texts).toStrictEqual([expectedKind, expectedName]);
      }
    );

    it.each<[ProjectGroupKind, string]>([
      ["external-modules", "External modules"],
      ["unresolved-modules", "Unresolved modules"],
      ["element-type", "No element type"],
      ["file-category", "No category"],
    ])(
      "should say nothing of a group of the kind %s with no key, whose name says what it is",
      (kind, expectedName) => {
        // Act
        const texts = [
          getGroupKindText({ kind, key: null }),
          getGroupText({ kind, key: null }),
        ];

        // Assert
        expect(texts).toStrictEqual([undefined, expectedName]);
      }
    );
  });

  describe("getGroupLabel", () => {
    it.each<[ProjectGroupKind, string | null, string]>([
      ["element-type", "component", "Element type component"],
      ["captured-value", "", "Captured value (empty)"],
      ["element-type", null, "No element type"],
      ["external-modules", null, "External modules"],
    ])(
      "should say what a group of the kind %s with the key %j is and its name: %s",
      (kind, key, expected) => {
        // Act
        const label = getGroupLabel({ kind, key });

        // Assert
        expect(label).toBe(expected);
      }
    );
  });

  describe("getShortName", () => {
    it.each<[ProjectGroupKind, string | null, string]>([
      ["element", "src/components/Price", "Price"],
      ["folder", "src/components", "components"],
      ["folder", "src", "src"],
      ["file", "src/modules/cart/total.ts", "total.ts"],
      ["file", "src/modules/cart/index.ts", "cart/index.ts"],
      ["file", "src/modules/cart/index.spec.ts", "cart/index.spec.ts"],
      ["file", "index.ts", "index.ts"],
      ["file", "src/indexes.ts", "indexes.ts"],
      ["file", null, "No file"],
      ["element", null, "No element"],
      ["external-module", "@mui/material/styles", "@mui/material/styles"],
      ["unresolved-module", "src/cart/Cart.module.css", "Cart.module.css"],
      ["unresolved-module", "src/gone/index", "gone/index"],
      ["unresolved-module", "../outside/icon.svg", "icon.svg"],
      ["unresolved-module", "missing.css", "missing.css"],
      ["unresolved-module", "index", "index"],
      ["captured-value", "a/b", "a/b"],
      ["external-modules", null, "External modules"],
    ])(
      "should name a group of the kind %s with the key %j as %s",
      (kind, key, expected) => {
        // Act
        const shortName = getShortName({ kind, key });

        // Assert
        expect(shortName).toBe(expected);
      }
    );
  });
});
