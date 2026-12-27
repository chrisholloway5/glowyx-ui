import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import type { Page } from "@playwright/test";
import type * as probes from "./app/probes/index.ts";
import { appDir } from "./build.ts";
import type { Shown } from "./list.ts";

declare global {
  interface Window {
    probes: typeof probes;
  }
}

/** Nothing listens there. Every request is answered from the built app, so no run needs a port. */
const origin = "http://localhost";

const types: Readonly<Record<string, string>> = {
  ".txt": "text/plain; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".woff2": "font/woff2",
};

export interface PieceOptions {
  /** Classes for the html element. Default none, which is light. */
  mode?: "dark" | "wireframe" | "dark wireframe";
  dir?: "rtl";
  /** An app with Tailwind, or one that has only styles.css. Default "tailwind". */
  styles?: "tailwind" | "prebuilt";
  /** Two of it at once, taken away and put back. */
  twice?: boolean;
  /** Props for it, in JSON: the other look of a section, or a list of another length. */
  props?: Readonly<Record<string, unknown>>;
  /** Whether the page runs scripts, for one of a whole template. Default `true`. */
  scripts?: boolean;
  /** Hears of each request for something that isn't the app's own. It gets no answer. */
  onForeign?: (url: string) => void;
}

/** Answers every request of a page with a file of a folder, and gives back the address of that folder. */
export async function serve(
  page: Page,
  folder: string,
  onForeign: PieceOptions["onForeign"],
): Promise<string> {
  await page.route(/^https?:/, async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) {
      onForeign?.(url.href);
      return route.abort();
    }
    const path = normalize(decodeURIComponent(url.pathname.replace(/\/$/, "/index.html")));
    try {
      const body = await readFile(join(folder, path));
      return await route.fulfill({
        body,
        contentType: types[extname(path)] ?? "application/octet-stream",
      });
    } catch {
      onForeign?.(url.href);
      return route.fulfill({ status: 404, body: "" });
    }
  });
  return origin;
}

/**
 * Opens one page of a piece, as `{ id, show }`: an example's name, "variants" or "block". Set the
 * window's size and the media features before. A spec of a piece's own may use it too.
 */
export async function openPiece(
  page: Page,
  { id, show }: Pick<Shown, "id" | "show">,
  { mode, dir, styles = "tailwind", twice = false, props, onForeign }: PieceOptions = {},
): Promise<void> {
  await serve(page, appDir, onForeign);
  const address = new URLSearchParams({ id, show, styles });
  if (mode) address.set("mode", mode);
  if (dir) address.set("dir", dir);
  if (twice) address.set("twice", "");
  if (props) address.set("props", JSON.stringify(props));
  await page.goto(`${origin}/?${address}`);
  const ready = page.locator("html[data-ready]");
  await ready.waitFor({ state: "attached" });
  const problem = await ready.getAttribute("data-ready");
  if (problem) throw new Error(problem);
}
