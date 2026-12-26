import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { expect, type Page, test } from "@playwright/test";
import { limits } from "../../../scripts/docs/limits";
import { isDrawn, itemHref } from "../src/content/kinds";
import { items } from "../src/lists/items";

const src = join(import.meta.dirname, "..", "src");

/** What each piece's examples say, and whether the example runs in the browser. */
const words = items.filter(isDrawn).flatMap((item) =>
  item.examples.flatMap((name) => {
    const text = readFileSync(join(src, "examples", `${name}.tsx`), "utf8");
    return [...text.matchAll(/"([^"\n]{12,})"/g)]
      .map(([, word = ""]) => word)
      .filter((word) => /^[\w ]*[a-z] [\w ]*$/.test(word))
      .map((word) => ({ item, word, runs: text.startsWith('"use client"') }));
  }),
);
/** What the site itself says on every page, such as in its sidebar. */
const siteWords = readdirSync(join(src, "site"), { recursive: true, encoding: "utf8" })
  .filter((name) => name.endsWith(".tsx"))
  .map((name) => readFileSync(join(src, "site", name), "utf8"))
  .join("\n");
/** The words that tell whose code a script holds: only one piece says them, in an example that runs there. */
const wordsOfOne = words.filter(
  ({ item, word, runs }) =>
    runs &&
    !siteWords.includes(word) &&
    !words.some((other) => other.word === word && other.item !== item),
);

/** Every script the page brings, with what it fetches once it stands. */
async function scriptsOf(page: Page, path: string): Promise<string[]> {
  const bodies: Promise<string>[] = [];
  page.on("response", (response) => {
    if (response.request().resourceType() === "script") bodies.push(response.text());
  });
  await page.goto(path, { waitUntil: "networkidle" });
  return Promise.all(bodies);
}

// A copy button asks whether the tab that it stands in is open (site/tab-opened.ts), on every page.
test("the library's Tabs come with the pages that have tabs", async ({ page }) => {
  const withTabs: string[] = [];
  for (const path of ["/", "/docs/vite/", "/docs/components/button/"]) {
    const scripts = await scriptsOf(page, path);
    if (scripts.some((text) => text.includes('"tabs-list"'))) withTabs.push(path);
  }
  expect(withTabs).toEqual(["/docs/components/button/"]);
});

// With hundreds of pieces, a page that carried the others' code would take many seconds to open.
for (const id of ["combobox", "line-chart", "separator"]) {
  test(`the page of ${id} carries its own examples and no other piece's`, async ({ page }) => {
    const item = items.filter(isDrawn).find((known) => known.id === id);
    if (!item) throw new Error(`no piece is called ${id}`);
    const scripts = await scriptsOf(page, itemHref(item));
    const all = scripts.join("\n");
    const found = wordsOfOne.filter(({ word }) => all.includes(word));
    const others = found.filter((mark) => mark.item !== item);
    expect(others.map(({ item, word }) => `${item.id}: ${word}`)).toEqual([]);
    // Words that never reach a script would prove nothing.
    if (wordsOfOne.some((mark) => mark.item === item)) expect(found).not.toEqual([]);
    const weight = scripts.reduce((sum, text) => sum + gzipSync(text).length, 0);
    expect(weight).toBeLessThan(limits.drawn.script);
  });
}
