import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "blog-archive", show: "block" };
const years = (page: Page) => page.getByRole("navigation", { name: "Years" });
const topOf = async (page: Page, name: string) =>
  (await page.getByRole("heading", { level: 2, name }).boundingBox())?.y ?? Number.NaN;

test("goes to a year, and says which one people are in", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  const link = years(page).getByRole("link", { name: /^2019/ });
  await link.click();
  await expect(page).toHaveURL(/#year-2019$/);
  await expect.poll(() => topOf(page, "2019")).toBeLessThan(60);
  await expect(link).toHaveAttribute("aria-current", "location");
  // The years have come along.
  await expect(link).toBeInViewport();
});

test("keeps the year above its pieces on a phone", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await openPiece(page, show);
  await page.getByRole("link", { name: "Three knots worth an evening" }).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 400));
  await expect.poll(() => topOf(page, "2024")).toBeLessThan(20);
  expect(await topOf(page, "2024")).toBeGreaterThanOrEqual(0);
});

test("brings back after a reload what somebody had found", async ({ page }) => {
  await openPiece(page, show);
  await page.getByRole("searchbox").fill("boat kitchen");
  await expect(page.locator("time")).toHaveCount(1);
  await expect(page).toHaveURL(/find=boat/);
  await page.reload();
  await expect(page.getByRole("searchbox")).toHaveValue("boat kitchen");
  await expect(page.locator("time")).toHaveCount(1);
  await page.getByRole("button", { name: "Show everything" }).click();
  await expect(page.locator("time")).toHaveCount(129);
});

test("shows the first answer to somebody who asks from far down", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  await years(page).getByRole("link", { name: /^2017/ }).click();
  await expect.poll(() => topOf(page, "2017")).toBeLessThan(60);
  await page.getByRole("searchbox").fill("tar");
  await expect(page.getByRole("link", { name: "Nineteen pages on tar" })).toBeInViewport();
  await expect(page.getByRole("searchbox")).toBeFocused();
});

test.describe("in California", () => {
  test.use({ timezoneId: "America/Los_Angeles" });
  test("a piece of 1 January stays in its year", async ({ page }) => {
    await openPiece(page, show);
    const year = page.getByRole("region", { name: "2019" });
    await expect(year.getByRole("link", { name: "Salt cod, begun two days ago" })).toBeVisible();
    await expect(year.locator("time").last()).toHaveText("1");
  });
});

test("scrolls through 2,000 pieces without a jump", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const pieces = Array.from({ length: 2000 }, (_, at) => ({
    id: `p${at}`,
    href: `#p${at}`,
    title: `A piece about the ${at}th thing that somebody mended`,
    published: `${2006 + (at % 20)}-${String((at % 12) + 1).padStart(2, "0")}-${String((at % 28) + 1).padStart(2, "0")}`,
    topics: [{ id: "boats", name: "Boats", href: "#boats" }],
  }));
  await openPiece(page, show, { props: { pieces, gaps: {} } });
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const guessed = await height();
  // What stands in the window stays there while the years above it and below it are drawn.
  for (let step = 0; step < 12; step++) {
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(80);
    const moved = await page.evaluate(async () => {
      const seen = [...document.querySelectorAll("time")].find(
        (time) => time.getBoundingClientRect().top > 200,
      );
      const before = seen?.getBoundingClientRect().top ?? 0;
      await new Promise((done) => setTimeout(done, 120));
      return Math.abs((seen?.getBoundingClientRect().top ?? 0) - before);
    });
    expect(moved).toBeLessThan(2);
  }
  await years(page).getByRole("link", { name: /^2006/ }).click();
  await expect.poll(() => topOf(page, "2006")).toBeLessThan(60);
  expect(Math.abs((await height()) - guessed) / guessed).toBeLessThan(0.1);
});

test("takes a subject away again with Back, and not a letter", { tag: "@engines" }, async ({
  page,
}) => {
  await openPiece(page, show);
  const field = page.getByRole("searchbox");
  const books = page.getByRole("radio", { name: "Books" });
  await books.check({ force: true });
  await expect(page).toHaveURL(/topic=books/);
  await field.pressSequentially("tar");
  await expect(page).toHaveURL(/find=tar/);
  await page.goBack();
  await expect(books).not.toBeChecked();
  await expect(field).toHaveValue("");
  await expect(page.locator("time")).toHaveCount(129);
  await page.goForward();
  await expect(books).toBeChecked();
  await expect(field).toHaveValue("tar");
});

test("goes on in the field once everything is shown again", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  await page.getByRole("searchbox").fill("boat");
  await page.getByRole("button", { name: "Show everything" }).press("Enter");
  await expect(page.getByRole("searchbox")).toBeFocused();
  await expect(page.locator("time")).toHaveCount(129);
  await page.goBack();
  await expect(page.getByRole("searchbox")).toHaveValue("boat");
});

test("shows everything for a subject that isn't there", async ({ page }) => {
  await openPiece(page, show);
  await page.evaluate(() => {
    const to = new URL(location.href);
    to.searchParams.set("topic", "constructor");
    history.replaceState(null, "", to);
  });
  await page.reload();
  await expect(page.locator("time")).toHaveCount(129);
  await expect(page.getByRole("radio", { name: "All subjects" })).toBeChecked();
});

test("without scripts has every piece, and nothing that does nothing", async ({
  browser,
  page,
}) => {
  await openPiece(page, show);
  const still = await withoutScripts(browser, page);
  await expect(still.locator("time")).toHaveCount(129);
  await expect(still.getByRole("searchbox")).toBeHidden();
  await expect(still.getByRole("radio").first()).toBeHidden();
  await still.getByRole("link", { name: /^2019/ }).first().click();
  await expect(still).toHaveURL(/#year-2019$/);
  await still.context().close();
});
