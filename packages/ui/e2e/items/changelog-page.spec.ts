import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "changelog-page", show: "block" };
const top = async (page: Page, selector: string) =>
  Math.round((await page.locator(selector).boundingBox())?.y ?? Number.NaN);

test("shows an old release that a link leads to, and hides the others", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show, { props: { first: 2 } });
  await expect(page.locator("#two-houses")).toBeVisible();
  await expect(page.locator("#offline")).toBeHidden();
  await page.evaluate(() => {
    location.hash = "offline";
  });
  await expect(page.locator("#offline")).toBeInViewport();
  await expect(page.locator("#costs")).toBeHidden();
});

test("keeps the date in sight beside a long release", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await openPiece(page, show);
  const start = await top(page, "#two-houses");
  await page.evaluate((y) => scrollTo(0, y + 200), start);
  await expect.poll(() => top(page, "#two-houses time")).toBeGreaterThan(20);
  expect(await top(page, "#two-houses h2")).toBeLessThan(0);
});

test("writes the search and the kind into the address", async ({ page }) => {
  await openPiece(page, show);
  await page.getByRole("radio", { name: "Fixed" }).check({ force: true });
  await page.getByRole("searchbox").fill("currencies");
  await expect(page.getByText("1 of 21 changes")).toBeVisible();
  await expect.poll(() => page.evaluate(() => location.search)).toContain("kind=fixed");
  await expect.poll(() => page.evaluate(() => location.search)).toContain("q=currencies");
  await expect(page.locator("section h2")).toHaveText(["Repairs before the season"]);
});

test("draws one line from the newest release to the last, and none on a phone", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show, { props: { first: 7 } });
  const rails = page.locator("section ol > li > div > span[aria-hidden]");
  const boxes = await rails.evaluateAll((all) =>
    all.map((one) => {
      const { top, bottom, left } = one.getBoundingClientRect();
      return { top, bottom, left };
    }),
  );
  expect(boxes).toHaveLength(7);
  for (const [at, box] of boxes.slice(1).entries()) {
    expect(Math.abs(box.top - (boxes[at]?.bottom ?? 0)), `before release ${at + 2}`).toBeLessThan(
      1,
    );
    expect(box.left).toBe(boxes[0]?.left);
  }
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(rails.filter({ visible: true })).toHaveCount(0);
});

test("finds its way in three hundred releases", async ({ page }) => {
  const releases = Array.from({ length: 300 }, (_, at) => ({
    id: `release-${at}`,
    date: `20${String(26 - Math.floor(at / 28)).padStart(2, "0")}-01-${String(28 - (at % 28)).padStart(2, "0")}`,
    title: `Release number ${at}`,
    changes: { new: ["A first line of words", "Another line"], fixed: ["A third one"] },
  }));
  await openPiece(page, show, { props: { releases } });
  await expect(page.locator("section ol > li").filter({ visible: true })).toHaveCount(5);
  await page.getByRole("searchbox").pressSequentially("number 29", { delay: 20 });
  await expect(page.getByText("39 of 900 changes")).toBeVisible();
});
