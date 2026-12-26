import { expect, test } from "@playwright/test";
import { type Expected, pageProblems, pagesOf } from "../../../scripts/docs/check-page";
import { hasPage, kinds } from "../src/content/kinds";
import { items } from "../src/lists/items";

const pieces = items.filter(hasPage);
const folders = new Set(pieces.map(({ kind }) => `/docs/${kinds[kind].page}/`));

const pages: Expected[] = [
  ...["/", "/docs/getting-started/", ...folders].map((path) => ({ path })),
  ...pieces.flatMap(pagesOf),
];
for (const expected of pages) {
  test(`${expected.path} is whole, silent in the console and fits a 320px phone`, async ({
    page,
  }) => {
    expect(await pageProblems(page, expected)).toEqual([]);
  });
}

test("/docs/ leads to Getting started", async ({ page }) => {
  await page.goto("/docs/");
  await expect(page.locator("main h1")).toHaveText("Getting started");
});

test("the check of a page finds what is wrong with it", async ({ page }) => {
  await page.route("**/broken/", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<main id="content"><p style="width: 400px" id="content">No heading</p></main>
        <script>console.error("a warning"); throw new Error("a fault")</script>`,
    }),
  );
  page.setDefaultTimeout(500);
  const problems = await pageProblems(page, { path: "/broken/", drawn: true, variants: true });
  expect(problems).toEqual([
    "says in the console: a warning",
    "throws: a fault",
    "has no heading",
    "has no preview",
    "has no way to install it",
    "has no table of props",
    "has no table of variants",
    "has two parts with the address #content",
    expect.stringMatching(/^is 4\d\dpx wide in a window of 320px$/),
  ]);
  expect(await pageProblems(page, { path: "/broken/", drawn: true, panel: true })).toContain(
    "has no live panel",
  );
  // Alone, a template may have no heading. But there has to be something to see.
  await page.route("**/alone/*/", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<main><ul${route.request().url().endsWith("/empty/") ? " hidden" : ""}><li>Acme</ul></main>`,
    }),
  );
  expect(await pageProblems(page, { path: "/alone/full/", alone: true })).toEqual([]);
  expect(await pageProblems(page, { path: "/alone/empty/", alone: true })).toEqual([
    "has no content",
  ]);
  expect(await pageProblems(page, { path: "/nowhere/" })).toEqual(["answers 404"]);
});
