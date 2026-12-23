/* global jest, beforeEach, Element, HTMLElement */

// jsdom has no `Worker`. The stand-in answers as the layout engine does, without loading it, so that a spec that renders the graph sees it laid out. A spec that needs a layout to wait or to fail says so to the stand-in; each test starts with one that answers at once
const {
  installLayoutWorker,
  resetLayoutWorkers,
} = require("./src/shared/testing/layoutWorker");

installLayoutWorker();

beforeEach(() => {
  resetLayoutWorkers();
});

// What the Map needs of a browser and jsdom does not have, in every spec that draws the graph. React Flow measures its nodes again when they change their size, which never happens here
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// The user asked for less motion, unless a spec says otherwise, so that the view of the Map goes to its place at once: the clock of its animation is not one that a spec can advance. The theme of MUI listens with the old methods
globalThis.matchMedia = (query) => ({
  matches: query === "(prefers-reduced-motion: reduce)",
  media: query,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
});

// React Flow asks its canvas for its size, which is 0 in jsdom, and then complains and works with another one. As in a browser, it has none inside a `hidden` element, and React Flow then keeps the last one: a spec that hides or shows the canvas sends the `resize` event of the window, which makes React Flow ask again. A spec that runs in Node has no elements
if (typeof HTMLElement !== "undefined") {
  // jsdom does not have it
  Element.prototype.checkVisibility = function checkVisibility() {
    return this.closest("[hidden]") === null;
  };

  for (const [property, size] of [
    ["offsetWidth", 1000],
    ["offsetHeight", 600],
  ]) {
    const { get: getSize } = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      property
    );

    Object.defineProperty(HTMLElement.prototype, property, {
      configurable: true,
      get() {
        return this.matches(".react-flow, .react-flow__renderer") &&
          this.checkVisibility()
          ? size
          : getSize.call(this);
      },
    });
  }
}

// The Emotion caches live as long as the modules of a spec file, so the CSS rules that a test inserts stay in the document for every later test of the file. jsdom's `getComputedStyle` reads every rule of the document, and Testing Library calls it for each element that a role query checks, so each test gets slower with the rules the earlier ones left. Each test starts with empty caches instead, and inserts only the rules of what it renders.

/** Every Emotion cache that the modules of the spec file create, the default one of `@emotion/react` included */
const mockCaches = [];

jest.mock("@emotion/cache", () => {
  const actual = jest.requireActual("@emotion/cache");

  return {
    ...actual,
    __esModule: true,
    default: (options) => {
      const cache = actual.default(options);

      mockCaches.push(cache);
      return cache;
    },
  };
});

beforeEach(() => {
  mockCaches.forEach((cache) => {
    cache.sheet.flush();
    Object.keys(cache.inserted).forEach((name) => {
      delete cache.inserted[name];
    });
  });
});
