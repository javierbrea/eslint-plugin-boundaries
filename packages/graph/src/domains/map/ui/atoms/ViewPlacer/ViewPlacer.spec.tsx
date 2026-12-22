import { act, render } from "@testing-library/react";
import { ReactFlow } from "@xyflow/react";
import type { ReactNode } from "react";

import type { MapFocus } from "@/domains/map/ui/helpers/mapDrawing";

import { ViewPlacer } from "./ViewPlacer";

const AREA: MapFocus = {
  kind: "area",
  area: { x: 0, y: 0, width: 400, height: 300 },
  padding: 0.05,
};
const OTHER_AREA: MapFocus = {
  kind: "area",
  area: { x: 40, y: 30, width: 200, height: 100 },
  padding: 0,
};
const POINT: MapFocus = { kind: "point", x: 7, y: 9 };

/** What a spec gets from the placer that it renders */
type Rendered = {
  /** The calls to show an area */
  readonly fitBounds: jest.Mock;
  /** The calls to center on a point */
  readonly setCenter: jest.Mock;
  /** Asks for another place */
  readonly place: (mapFocus: MapFocus | null) => void;
  /** Hides or shows what contains the canvas. React Flow measures it then, unless the spec says that it is late */
  readonly setHidden: (isHidden: boolean, isLate?: boolean) => void;
};

/** Makes React Flow measure its canvas, as it does in a browser when the size changes */
function measure(): void {
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

/** Says that the user did not ask for less motion */
function allowMotion(): void {
  const media = window.matchMedia("");

  jest.spyOn(window, "matchMedia").mockReturnValue(media);
}

/**
 * Renders the placer inside React Flow.
 * @param firstFocus The first place.
 * @param startsHidden Whether what contains the canvas starts hidden.
 * @returns The calls that move the view, and what a spec changes.
 */
function renderPlacer(
  firstFocus: MapFocus | null,
  startsHidden = false
): Rendered {
  const flow = {
    fitBounds: jest.fn(),
    setCenter: jest.fn(),
    getZoom: () => 0.5,
  };
  let mapFocus = firstFocus;
  let isHidden = startsHidden;
  const draw = (): ReactNode => (
    <div hidden={isHidden}>
      <ReactFlow>
        <ViewPlacer flow={flow} mapFocus={mapFocus} />
      </ReactFlow>
    </div>
  );
  const { rerender } = render(draw());

  return {
    fitBounds: flow.fitBounds,
    setCenter: flow.setCenter,
    place: (next) => {
      mapFocus = next;
      rerender(draw());
    },
    setHidden: (next, isLate = false) => {
      isHidden = next;
      rerender(draw());
      if (!isLate) {
        measure();
      }
    },
  };
}

describe("ViewPlacer", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    allowMotion();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  describe("a canvas with a size", () => {
    it("should take the view to the first place at once, and to the next one little by little", () => {
      // Arrange
      const { fitBounds, place } = renderPlacer(AREA);

      // Act
      place(OTHER_AREA);

      // Assert
      expect(fitBounds.mock.calls).toEqual([
        [AREA.area, { padding: 0.05, duration: 0 }],
        [OTHER_AREA.area, { padding: 0, duration: 250 }],
      ]);
    });

    it("should center on a point with the zoom that there is", () => {
      // Arrange
      const { fitBounds, setCenter, place } = renderPlacer(AREA);

      // Act
      place(POINT);

      // Assert
      expect(fitBounds).toHaveBeenCalledTimes(1);
      expect(setCenter.mock.calls).toEqual([
        [7, 9, { zoom: 0.5, duration: 250 }],
      ]);
    });

    it("should go at once to every place when the user asked for less motion", () => {
      // Arrange
      jest.restoreAllMocks();
      const { fitBounds, place } = renderPlacer(AREA);

      // Act
      place(OTHER_AREA);

      // Assert
      expect(fitBounds).toHaveBeenLastCalledWith(OTHER_AREA.area, {
        padding: 0,
        duration: 0,
      });
    });

    it("should leave the view where it is when there is nothing to show, and when the size changes", () => {
      // Arrange
      const { fitBounds, setCenter, place } = renderPlacer(AREA);

      // Act
      place(null);
      measure();

      // Assert
      expect(fitBounds).toHaveBeenCalledTimes(1);
      expect(setCenter).not.toHaveBeenCalled();
    });
  });

  describe("a canvas with no size", () => {
    it("should wait until it is shown for the first time", () => {
      // Arrange
      const { fitBounds, setHidden } = renderPlacer(AREA, true);
      const { length: callsBefore } = fitBounds.mock.calls;

      // Act
      setHidden(false);

      // Assert
      expect(callsBefore).toBe(0);
      expect(fitBounds.mock.calls).toEqual([
        [AREA.area, { padding: 0.05, duration: 0 }],
      ]);
    });

    it("should wait until React Flow measures the canvas that is shown for the first time", () => {
      // Arrange
      const { fitBounds, place, setHidden } = renderPlacer(AREA, true);
      setHidden(false, true);

      // Act
      place(OTHER_AREA);
      const { length: callsBefore } = fitBounds.mock.calls;
      measure();

      // Assert
      expect(callsBefore).toBe(0);
      expect(fitBounds.mock.calls).toEqual([
        [OTHER_AREA.area, { padding: 0, duration: 0 }],
      ]);
    });

    it("should go at once only to the last place that came while it was hidden", () => {
      // Arrange
      const { fitBounds, setCenter, place, setHidden } = renderPlacer(AREA);
      setHidden(true);
      place(POINT);
      place(OTHER_AREA);
      const { length: callsBefore } = fitBounds.mock.calls;

      // Act
      setHidden(false);

      // Assert
      expect(callsBefore).toBe(1);
      expect(fitBounds.mock.calls.slice(1)).toEqual([
        [OTHER_AREA.area, { padding: 0, duration: 0 }],
      ]);
      expect(setCenter).not.toHaveBeenCalled();
    });

    it("should go once to a place that waited, however many times it is hidden and shown", () => {
      // Arrange
      const { fitBounds, setHidden } = renderPlacer(AREA, true);
      setHidden(false);

      // Act
      setHidden(true);
      setHidden(false);

      // Assert
      expect(fitBounds).toHaveBeenCalledTimes(1);
    });

    it("should go little by little to the place that comes after one that waited", () => {
      // Arrange
      const { fitBounds, place, setHidden } = renderPlacer(AREA, true);
      setHidden(false);

      // Act
      place(OTHER_AREA);

      // Assert
      expect(fitBounds).toHaveBeenLastCalledWith(OTHER_AREA.area, {
        padding: 0,
        duration: 250,
      });
    });

    it.each(["offsetWidth", "offsetHeight"] as const)(
      "should wait too when it is folded and not hidden, with an %s of 0",
      (property) => {
        // Arrange
        // React Flow says in the console that the canvas needs a size
        jest.spyOn(console, "warn").mockReturnValue();
        const size = jest
          .spyOn(HTMLElement.prototype, property, "get")
          .mockReturnValue(0);
        const { fitBounds } = renderPlacer(AREA);
        // Its other side changes, and there is still nowhere to place the view
        measure();
        const { length: callsBefore } = fitBounds.mock.calls;

        // Act
        size.mockRestore();
        measure();

        // Assert
        expect(callsBefore).toBe(0);
        expect(fitBounds).toHaveBeenCalledTimes(1);
      }
    );

    it("should forget the place that waits when there is nothing to show any more", () => {
      // Arrange
      const { fitBounds, place, setHidden } = renderPlacer(AREA, true);

      // Act
      place(null);
      setHidden(false);

      // Assert
      expect(fitBounds).not.toHaveBeenCalled();
    });
  });
});
