import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "docs-home-page", show: "block" };
const noteRead = (page: Page, last: string, seen: string[]) =>
  page.evaluate(
    (value) => localStorage.setItem("docs-read", JSON.stringify({ value, at: Date.now() })),
    { last, seen },
  );
const topOf = async (page: Page, name: string) =>
  (await page.getByRole("heading", { name }).boundingBox())?.y ?? 0;

test("offers the page that was read last, and nothing moves when it comes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  const before = await topOf(page, "New here");
  await expect(page.getByText("You last read")).toHaveCount(0);

  await noteRead(page, "/docs/comments", ["/docs/comments", "/docs/start"]);
  await openPiece(page, show);
  const line = page.getByText("You last read");
  await expect(line.getByRole("link")).toHaveAttribute("href", "/docs/comments");
  await expect(page.getByText("Opened before")).toHaveCount(1);
  expect(Math.abs((await topOf(page, "New here")) - before)).toBeLessThan(1);
  // It is an offer: the page itself stays.
  expect(new URL(page.url()).pathname).not.toContain("comments");
});

test("the search sends its words to the results", async ({ page }) => {
  await openPiece(page, show, { props: { results: "/find" } });
  await page.route("**/find?*", (route) =>
    route.fulfill({ contentType: "text/html", body: "<h1>Results</h1>" }),
  );
  await page
    .getByRole("main")
    .getByRole("searchbox", { name: "Search the guide" })
    .fill("no network");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Results" })).toBeVisible();
  expect(new URL(page.url()).searchParams.get("q")).toBe("no network");
});

test("a subject with many pages unfolds the rest by keys", async ({ page }) => {
  const pages = Array.from({ length: 9 }, (_, at) => ({ title: `Page ${at + 1}`, href: `/${at}` }));
  await openPiece(page, show, { props: { tree: [{ title: "Many", pages }] } });
  const last = page.getByRole("link", { name: "Page 9" });
  await expect(last).toBeHidden();
  await page.getByText("5 more pages").focus();
  await page.keyboard.press("Enter");
  await expect(last).toBeVisible();
});

test("the lists of a row begin at one height", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openPiece(page, show);
  // The line above it is shorter for the one than for the other.
  const topOfLink = async (name: string) =>
    (await page.getByRole("link", { name }).last().boundingBox())?.y;
  expect(await topOfLink("Publish a page")).toBe(await topOfLink("Host the server yourself"));
});

for (const dir of [undefined, "rtl"] as const) {
  test(`is no wider than a phone with large text, ${dir ?? "ltr"}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openPiece(page, show, dir && { dir });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    // The words of a step keep the width of the page.
    const step = await page.getByRole("listitem").filter({ hasText: "eleven lines" }).boundingBox();
    const text = await page.getByText("eleven lines").boundingBox();
    expect(text?.width).toBeGreaterThan((step?.width ?? 0) * 0.8);
  });
}

test("without scripts the search, the lists and the links are there", async ({ browser, page }) => {
  await openPiece(page, show);
  const still = await withoutScripts(browser, page);
  await expect(still.getByRole("heading", { name: "All subjects" })).toBeVisible();
  await expect(still.getByRole("searchbox", { name: "Search the guide" })).toBeVisible();
  await expect(still.getByRole("link", { name: "Back up and restore" }).first()).toBeVisible();
  await still.context().close();
});
