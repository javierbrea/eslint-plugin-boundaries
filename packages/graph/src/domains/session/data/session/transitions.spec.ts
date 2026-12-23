import type { GraphEvaluation } from "@/contract";
import { setPathGlob } from "@/domains/session/helpers/graphOptions";
import {
  OTHER_POLICIES_ANALYSIS,
  SMALL_ANALYSIS,
  evaluateSmallProject,
} from "@/shared/testing/analyses";

import type { SessionState } from "./session.types";
import {
  INITIAL_STATE,
  changeExpanded,
  changeOptions,
  receiveEvaluation,
} from "./transitions";

const NODE_ID = "element-type:component";
const PROBLEMS = [{ title: "It is not valid JSON5", detail: "Line 3" }];
const STALE: GraphEvaluation = { status: "stale" };
const INVALID: GraphEvaluation = { status: "invalid", problems: PROBLEMS };

/** A session in use: something is filtered, open, selected and chosen */
const IN_USE: SessionState = {
  evaluation: { status: "current", analysis: SMALL_ANALYSIS },
  problems: null,
  analysis: SMALL_ANALYSIS,
  options: { policies: [0], expanded: [NODE_ID] },
  selection: { kind: "node", id: NODE_ID },
  toggledNode: { id: NODE_ID, isExpanded: true },
  viewId: "map",
  animations: "off",
};

describe("Transitions", () => {
  describe("receiveEvaluation", () => {
    it("should keep the analysis of the project", () => {
      // Arrange
      const evaluation: GraphEvaluation = {
        status: "current",
        analysis: SMALL_ANALYSIS,
      };

      // Act
      const state = receiveEvaluation(INITIAL_STATE, evaluation);

      // Assert
      expect(state).toStrictEqual({
        ...INITIAL_STATE,
        evaluation,
        analysis: SMALL_ANALYSIS,
      });
    });

    it("should change nothing else with a stale evaluation", () => {
      // Act
      const state = receiveEvaluation(IN_USE, STALE);

      // Assert
      expect(state).toStrictEqual({
        ...IN_USE,
        evaluation: STALE,
      });
    });

    it("should keep the problems with a stale evaluation", () => {
      // Arrange
      const invalid = receiveEvaluation(IN_USE, INVALID);

      // Act
      const state = receiveEvaluation(invalid, STALE);

      // Assert
      expect(state.problems).toBe(PROBLEMS);
    });

    it("should keep everything that the user chose, and the last analysis, with an invalid config", () => {
      // Act
      const state = receiveEvaluation(IN_USE, INVALID);

      // Assert
      expect(state).toStrictEqual({
        ...IN_USE,
        evaluation: INVALID,
        problems: PROBLEMS,
      });
    });

    it("should forget the problems and the node just toggled with a new analysis, and keep what the user chose", () => {
      // Arrange
      const analysis = evaluateSmallProject();
      const evaluation: GraphEvaluation = { status: "current", analysis };
      const invalid = receiveEvaluation(IN_USE, INVALID);

      // Act
      const state = receiveEvaluation(invalid, evaluation);

      // Assert
      expect(state).toStrictEqual({
        ...IN_USE,
        evaluation,
        analysis,
        toggledNode: null,
      });
      expect(state.options).toBe(IN_USE.options);
    });

    it("should change nothing else when the host passes the same analysis again", () => {
      // Arrange
      const evaluation: GraphEvaluation = {
        status: "current",
        analysis: SMALL_ANALYSIS,
      };

      // Act
      const state = receiveEvaluation(IN_USE, evaluation);

      // Assert
      expect(state).toStrictEqual({
        ...IN_USE,
        evaluation,
      });
    });

    it("should adjust the options to an analysis with other policies, and forget the node just toggled", () => {
      // Act
      const state = receiveEvaluation(IN_USE, {
        status: "current",
        analysis: OTHER_POLICIES_ANALYSIS,
      });

      // Assert
      expect(state.options).toStrictEqual({ expanded: [NODE_ID] });
      expect(state.toggledNode).toBeNull();
    });

    it("should compare the policies with the ones before the config was invalid", () => {
      // Arrange
      const invalid = receiveEvaluation(IN_USE, INVALID);

      // Act
      const state = receiveEvaluation(invalid, {
        status: "current",
        analysis: OTHER_POLICIES_ANALYSIS,
      });

      // Assert
      expect(state.options).toStrictEqual({ expanded: [NODE_ID] });
    });
  });

  describe("changeOptions", () => {
    it("should change the options and forget the node just toggled", () => {
      // Act
      const state = changeOptions(IN_USE, (options) =>
        setPathGlob(options, "src/**")
      );

      // Assert
      expect(state).toStrictEqual({
        ...IN_USE,
        options: { ...IN_USE.options, pathGlob: "src/**" },
        toggledNode: null,
      });
    });

    it("should return the same state when the options do not change", () => {
      // Act
      const state = changeOptions(IN_USE, (options) => options);

      // Assert
      expect(state).toBe(IN_USE);
    });
  });

  describe("changeExpanded", () => {
    it.each([
      ["open", "element-type:module", true, [NODE_ID, "element-type:module"]],
      ["close", NODE_ID, false, undefined],
    ])(
      "should %s a node and keep it as the one just toggled",
      (_action, id, isExpanded, expanded) => {
        // Act
        const state = changeExpanded(IN_USE, id, isExpanded);

        // Assert
        expect(state.options.expanded).toEqual(expanded);
        expect(state.toggledNode).toStrictEqual({ id, isExpanded });
      }
    );

    it("should return the same state when the node is already so", () => {
      // Act
      const state = changeExpanded(IN_USE, NODE_ID, true);

      // Assert
      expect(state).toBe(IN_USE);
    });
  });
});
