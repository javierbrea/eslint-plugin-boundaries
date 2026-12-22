# @boundaries/ui-kit

The MUI theme, the theme root and the domain-free React components of JS Boundaries. It is private: the [playground](../playground) and the [graph](../graph) are built with it, and the [website](../website) bundles it with the components that it renders.

## Usage

A React component of the repository renders its content inside `ThemeRoot`, and builds it with the components of the package:

```tsx
import { Icon, PaneHead, ThemeRoot } from "@boundaries/ui-kit";

export function Panel() {
  return (
    <ThemeRoot>
      <PaneHead label="Project" />
      <Icon name="check" />
    </ThemeRoot>
  );
}
```

`ThemeRoot` is as tall as its container. It scopes the theme and its styles to its own element, and renders the dialogs, the menus and the tooltips inside it, so the page around it keeps its own look.

The host of the page provides the peer dependencies (`react`, `react-dom`, `@mui/material`, `@emotion/react`, `@emotion/styled`) and loads the `--jsb-*` design tokens and the fonts of [`@boundaries/design-tokens`](../design-tokens), which this package reads and does not load. The components follow the `data-theme` attribute (`light` or `dark`) of its `<html>` element.

## Testing

`@boundaries/ui-kit/testing` has the page objects of the components for jsdom, the `Pom` base that the page objects of a consumer extend, and `renderInRoot`, which renders inside a `ThemeRoot`:

```tsx
import { PaneHead } from "@boundaries/ui-kit";
import { PaneHeadPom, renderInRoot } from "@boundaries/ui-kit/testing";

renderInRoot(<PaneHead label="File" path="src/index.js" />);

expect(new PaneHeadPom({ name: "File" }).path).toBe("src/index.js");
```

`@boundaries/ui-kit/playwright` has the base and the page objects for browser specs, which run in Node.js inside the Playwright runner.

## Development

```bash
pnpm nx check:all ui-kit                                      # lint, types, spelling, tests and builds
pnpm --filter @boundaries/ui-kit build --watch src --no-clean # build again on every change
```

A consumer loads the built package. To see a change in the harness of the playground or of the graph, run `pnpm nx dev playground` or `pnpm nx dev graph` in one terminal and the second command above in another: the page updates without a reload.
