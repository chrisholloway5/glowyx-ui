import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "blog-magazine", show: "block" };
const lead = "The ferry will stop here again, on Sundays";

test("lies in three columns, two, and one, and never wider than the window", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const start = (name: string) =>
    page.getByRole("heading", { name, exact: true }).evaluate((el) => {
      const { left, top } = el.getBoundingClientRect();
      return { left: Math.round(left), top: Math.round(top + window.scrollY) };
    });
  for (const width of [320, 390, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const content = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(content, `${width}`).toBeLessThanOrEqual(width);
    const [top, briefs, opinions] = [
      await start(lead),
      await start("In brief"),
      await start("In our opinion, and yours"),
    ];
    if (width >= 1024) {
      expect(briefs.left).toBeLessThan(top.left);
      expect(top.left).toBeLessThan(opinions.left);
      expect(briefs.top).toBe(opinions.top);
    } else if (width === 768) {
      expect(briefs.top).toBeGreaterThan(top.top);
      expect(briefs.top).toBe(opinions.top);
    } else {
      expect(briefs.top).toBeGreaterThan(top.top);
      expect(opinions.top).toBeGreaterThan(briefs.top);
    }
  }
});

test("shows three briefs on a phone, and the way to the rest", async ({ page }) => {
  await openPiece(page, show);
  const briefs = page.locator("a[href^='#brief-']").filter({ visible: true });
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(briefs).toHaveCount(3);
  await expect(page.getByRole("link", { name: "All briefs" })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(briefs).toHaveCount(6);
});

test("opens a piece from anywhere on it", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  // The link's surface lies above the words, which Playwright would wait for in vain.
  const over = { force: true };
  await page.getByText("From 5 July it comes at ten past nine").click(over);
  await expect(page).toHaveURL(/#the-ferry-will-stop-here-again-on-sundays$/);
  await page.locator("time", { hasText: "11:40" }).click(over);
  await expect(page).toHaveURL(/#brief-low-water$/);
  await page.locator("li", { hasText: "Two new planks" }).locator("time").click(over);
  await expect(page).toHaveURL(/#two-new-planks$/);
});

test("offers what has come out in the place of its time, and moves nothing for it", {
  tag: "@engines",
}, async ({ page }) => {
  const heights: number[] = [];
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const fresh of [0, 12]) {
      await openPiece(page, show, { props: { fresh } });
      const top = await page
        .getByRole("heading", { name: lead })
        .evaluate((el) => el.getBoundingClientRect().top);
      heights.push(top);
      await expect(page.getByRole("button", { name: "Show them" })).toHaveCount(fresh ? 1 : 0);
    }
    expect(heights.at(-1), `${width}`).toBe(heights.at(-2));
  }
  await expect(page.getByRole("status")).toHaveText("12 new pieces since 14:45");
  const loaded = page.waitForEvent("load");
  await page.getByRole("button", { name: "Show them" }).click();
  await loaded;
});

test("prints as a list, without its pictures", async ({ page }) => {
  await page.setViewportSize({ width: 794, height: 1100 });
  await openPiece(page, show, { props: { fresh: 2 } });
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("[data-slot=article-media]").filter({ visible: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Show them" })).toBeHidden();
  await expect(page.getByRole("link", { name: "Bread for people who work nights" })).toBeVisible();
});
