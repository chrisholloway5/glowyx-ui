import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/sticky-bar.fixture", "body{margin:0}");
test.use({ viewport: { width: 600, height: 600 } });

const box = async (page: Page, id: string) => {
  const { y = Number.NaN, height = Number.NaN } = (await page.getByTestId(id).boundingBox()) ?? {};
  return { top: Math.round(y), bottom: Math.round(y + height) };
};
const scroll = (page: Page, to: number) => page.evaluate((to) => scrollTo(0, to), to);

test("a second bar stands below the first, also when that one wraps", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await scroll(page, 900);
  await expect.poll(() => box(page, "first")).toMatchObject({ top: 0 });
  const wide = (await box(page, "first")).bottom;
  await expect.poll(async () => (await box(page, "second")).top).toBe(wide);
  await page.setViewportSize({ width: 320, height: 600 });
  await expect.poll(async () => (await box(page, "first")).bottom).toBe(wide + 40);
  await expect.poll(async () => (await box(page, "second")).top).toBe(wide + 40);
});

test("it says once that it sticks", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await expect(page.getByRole("status")).toHaveText("");
  for (const to of [98, 99, 100, 101, 102, 103, 140, 400]) await scroll(page, to);
  await expect(page.getByTestId("first")).toHaveAttribute("data-stuck");
  await expect(page.getByRole("status")).toHaveText("true");
  await scroll(page, 0);
  await expect(page.getByTestId("first")).not.toHaveAttribute("data-stuck");
  await expect(page.getByRole("status")).toHaveText("true false");
});

test("what gets the focus isn't behind the bars", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await scroll(page, 2500);
  await expect(page.getByTestId("second")).toHaveAttribute("data-stuck");
  const link = page.getByRole("link", { name: "Far down" });
  await link.focus();
  const { bottom } = await box(page, "second");
  await expect.poll(async () => (await link.boundingBox())?.y ?? 0).toBeGreaterThanOrEqual(bottom);
});

test("at the bottom it stays in sight until its own place comes", async ({ page }) => {
  await open(page);
  await expect.poll(async () => (await box(page, "last")).bottom).toBe(600);
  await expect(page.getByTestId("last")).toHaveAttribute("data-stuck");
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(page.getByTestId("last")).not.toHaveAttribute("data-stuck");
  await expect.poll(async () => (await box(page, "last")).bottom).toBe(300);
});

test("a bar that takes more than half the window goes away with the page", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "tall" }).click();
  await scroll(page, 1000);
  await expect.poll(async () => (await box(page, "first")).bottom).toBeLessThan(0);
});

test("it can leave on the way down, and comes back for the focus", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "hide" }).click();
  await scroll(page, 800);
  await expect.poll(async () => (await box(page, "first")).bottom).toBeLessThanOrEqual(0);
  await scroll(page, 740);
  await expect.poll(async () => (await box(page, "first")).top).toBe(0);
  await scroll(page, 1200);
  await expect.poll(async () => (await box(page, "first")).bottom).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "In the bar" }).focus();
  await expect.poll(async () => (await box(page, "first")).top).toBe(0);
});

test("a bar that comes back stands before the next one, which follows with nobody scrolling", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "both" }).click();
  // The second stands at 360px: 40 below the edge of the first, and free once that has left.
  await scroll(page, 330);
  await expect(page.getByTestId("first")).toHaveAttribute("data-away");
  await expect.poll(async () => (await box(page, "second")).top).toBe(30);
  await expect(page.getByTestId("second")).not.toHaveAttribute("data-stuck");
  await scroll(page, 900);
  await expect.poll(async () => (await box(page, "second")).top).toBe(0);
  await scroll(page, 860);
  await expect.poll(async () => (await box(page, "first")).top).toBe(0);
  await expect.poll(async () => (await box(page, "second")).top).toBe(60);
});

test("one that only shows while it sticks stays as long as the focus is in it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "only" }).click();
  const inBar = page.getByRole("button", { name: "In the bar", includeHidden: true });
  await expect(inBar).toBeHidden();
  await scroll(page, 800);
  await expect(inBar).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(inBar).toBeFocused();
  // Its own place comes back into view while somebody is still in it.
  await scroll(page, 0);
  await expect(page.getByTestId("first")).not.toHaveAttribute("data-stuck");
  // Longer than it takes to fade.
  await page.waitForTimeout(400);
  await expect(inBar).toBeFocused();
  await expect(inBar).toBeVisible();
  await expect(page.getByTestId("first")).toHaveCSS("opacity", "1");
  await inBar.blur();
  await expect(inBar).toBeHidden();
});
