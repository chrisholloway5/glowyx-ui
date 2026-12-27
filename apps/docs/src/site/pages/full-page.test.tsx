// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type * as Pieces from "../block-pieces";
import { FullPage } from "./full-page";

const src = join(import.meta.dirname, "..", "..");

vi.mock("../site-header", () => ({ SiteHeader: () => <header>Glowyx UI</header> }));
// What a section imports is asked of the registry, which only the build of the site writes.
vi.mock("../block-pieces", async (load) => ({
  ...(await load<typeof Pieces>()),
  importedBy: () => [],
}));
vi.mock("../block-files", () => ({
  readBlockFiles: (id: string) => [
    { name: `${id}.tsx`, code: readFileSync(join(src, "blocks", id, `${id}.tsx`), "utf8") },
  ],
}));

/** What the stylesheet takes off a section's own page when it stands in a frame. */
const css = readFileSync(join(src, "app", "globals.css"), "utf8");
const hidden = /\.framed (body > :is\([^{]+\)) \{\s*display: none;/.exec(css)?.[1] ?? "";

it.each([
  ["stands above the section", "figures-row"],
  ["goes with a section as high as the window", "ai-chat"],
  ["goes with a section that brings the main part", "shell-sidebar"],
])("the site's header isn't in a frame where it %s", (_, id) => {
  document.body.innerHTML = renderToStaticMarkup(<FullPage id={id}>Section</FullPage>);
  expect(document.querySelector("header")?.closest(hidden)).toBeTruthy();
  expect(document.getElementById("content")?.closest(hidden)).toBeNull();
});
