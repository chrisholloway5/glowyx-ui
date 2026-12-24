/**
 * What a test renders on a server finds jsdom's document, so `useIsomorphicLayoutEffect` takes the
 * layout effect as in a browser, and React 18 warns of each one. A real server has no document, and
 * nothing to warn of: e2e/pieces/server.ts looks at every piece on one, with both versions of React.
 */
import { vi } from "vitest";

/** Calls a renderer and leaves this one warning out, whoever listens to the console. */
function withoutLayoutWarning<Result>(render: () => Result): Result {
  const error = console.error;
  console.error = (...args: unknown[]) => {
    if (!/^Warning: useLayoutEffect does nothing on the server/.test(String(args[0]))) {
      error(...args);
    }
  };
  try {
    return render();
  } finally {
    console.error = error;
  }
}

vi.mock("react-dom/server", async (original) => {
  const real = await original<typeof import("react-dom/server")>();
  const { renderToString, renderToStaticMarkup } = real;
  return {
    ...real,
    renderToString: (...args: Parameters<typeof renderToString>) =>
      withoutLayoutWarning(() => renderToString(...args)),
    renderToStaticMarkup: (...args: Parameters<typeof renderToStaticMarkup>) =>
      withoutLayoutWarning(() => renderToStaticMarkup(...args)),
  };
});
