/** What server.ts runs without a browser's globals: a page of a piece as a server sends it. */
import type { ReactNode } from "react";
import { renderToPipeableStream, renderToString } from "react-dom/server";
import { pageOf } from "./server-page.ts";

/**
 * Waits for what a page fetches while it is rendered, such as the drawings of Shop Picture. The servers of frameworks
 * wait for it, and renderToString can't. Once fetched it stays, so renderToString has it too. What goes wrong here
 * goes wrong there as well, and is told there.
 */
const isFetched = (page: ReactNode) =>
  new Promise<void>((done) => {
    renderToPipeableStream(page, {
      onAllReady: done,
      onShellError: () => done(),
      onError: () => {},
    });
  });

export async function render(id: string, show: string): Promise<string> {
  const page = await pageOf(id, show);
  await isFetched(page);
  return renderToString(page);
}
