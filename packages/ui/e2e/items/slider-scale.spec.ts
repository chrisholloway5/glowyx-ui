import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/slider-scale.fixture", "body{margin:0}");

test.use({ viewport: { width: 320, height: 900 } });

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not on the page");
  return { ...box, right: box.x + box.width, middle: box.x + box.width / 2 };
}

/** Drags the first thumb of a scene to a part of its track, from 0 at the left or the bottom to 1. */
async function drag(page: Page, id: string, to: number, vertical = false) {
  const scene = page.getByTestId(id);
  const thumb = await boxOf(scene.locator("[data-slot=slider-thumb]").first());
  const track = await boxOf(scene.locator("[data-slot=slider-track]"));
  await page.mouse.move(thumb.middle, thumb.y + thumb.height / 2);
  await page.mouse.down();
  const x = vertical ? track.middle : track.x + 10 + (track.width - 20) * to;
  const y = vertical ? track.y + track.height - 10 - (track.height - 20) * to : track.y + 3;
  await page.mouse.move(x, y, { steps: 5 });
}

test("labels at the ends stay inside, and those that would touch go", async ({ page }) => {
  await openPage(page);
  const scene = page.getByTestId("ends");
  const slider = await boxOf(scene.locator("[data-slot=slider]"));
  const first = await boxOf(scene.getByText("Strongly disagree"));
  const last = await boxOf(scene.getByText("Strongly agree"));
  expect(first.x).toBeGreaterThanOrEqual(slider.x - 0.5);
  expect(last.right).toBeLessThanOrEqual(slider.right + 0.5);
  // The chosen one stays, its neighbours don't.
  await expect(scene.getByText("Undecided")).toBeVisible();
  await expect(scene.getByText("Rather not")).toBeHidden();
  await expect(scene.getByText("Agree", { exact: true })).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  // With room for them, they are back.
  await page.setViewportSize({ width: 1200, height: 900 });
  await expect(scene.getByText("Rather not")).toBeVisible();
  const label = await boxOf(scene.getByText("Undecided"));
  const thumb = await boxOf(scene.locator("[data-slot=slider-thumb]"));
  expect(Math.abs(label.middle - thumb.middle)).toBeLessThan(1);
});

test("on an uneven scale the thumb stays under the pointer, and its bubble says the value", async ({
  page,
}) => {
  await openPage(page);
  const scene = page.getByTestId("uneven");
  const bubble = scene.locator("[data-slot=slider-bubble]");
  await expect(bubble).toHaveCSS("opacity", "0");
  await drag(page, "uneven", 0.5);
  await expect(page.getByRole("slider", { name: "Price" })).toHaveValue("1000");
  await expect(bubble).toHaveCSS("opacity", "1");
  await expect(bubble).toHaveText("1,000");
  const thumb = await boxOf(scene.locator("[data-slot=slider-thumb]"));
  const mark = await boxOf(scene.locator("[data-slot=slider-mark-tick]").nth(2));
  expect(Math.abs(thumb.middle - mark.middle)).toBeLessThan(1);
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await expect(bubble).toHaveCSS("opacity", "0");
});

test("a dragged thumb stops at the marks only", async ({ page }) => {
  await openPage(page);
  const storage = page.getByRole("slider", { name: "Storage" });
  await drag(page, "snap", 0.4);
  await expect(storage).toHaveValue("512");
  await page.mouse.up();
  await drag(page, "snap", 0.8);
  await expect(storage).toHaveValue("1024");
  await page.mouse.up();
});

test("two bubbles that meet become one", async ({ page }) => {
  await openPage(page);
  const scene = page.getByTestId("range");
  await expect(scene.getByText("20 to 80")).toBeHidden();
  await drag(page, "range", 0.77);
  await expect(scene.getByText("77 to 80")).toBeVisible();
  await expect(scene.getByText("77", { exact: true })).toBeHidden();
  await drag(page, "range", 0.1);
  await expect(scene.getByText("10", { exact: true })).toBeVisible();
  await expect(scene.getByText("10 to 80")).toBeHidden();
  await page.mouse.up();
});

test("a bubble at the edge of the window stays inside it", async ({ page }) => {
  await openPage(page);
  const text = await boxOf(page.getByText("a hundred per cent of it"));
  expect(text.right).toBeLessThanOrEqual(320);
  expect(text.width).toBeGreaterThan(100);
});

test("it runs from right to left, marks and pointer too", async ({ page }) => {
  await openPage(page);
  const scene = page.getByTestId("rtl");
  const slider = await boxOf(scene.locator("[data-slot=slider]"));
  const ten = await boxOf(scene.getByText("ten", { exact: true }));
  const most = await boxOf(scene.getByText("a hundred thousand"));
  expect(ten.x).toBeGreaterThan(slider.right - 40);
  expect(most.x).toBeGreaterThanOrEqual(slider.x - 0.5);
  await drag(page, "rtl", 0.75);
  await expect(page.getByRole("slider", { name: "From the right" })).toHaveValue("100");
  await page.mouse.up();
});

test("upright, a label stands beside its mark and the thumb follows", async ({ page }) => {
  await openPage(page);
  const scene = page.getByTestId("upright");
  await drag(page, "upright", 0.5, true);
  await page.mouse.up();
  await expect(page.getByRole("slider", { name: "Upright" })).toHaveValue("1000");
  const thumb = await boxOf(scene.locator("[data-slot=slider-thumb]"));
  const label = await boxOf(scene.locator("[data-slot=slider-mark-label]").nth(2));
  expect(Math.abs(thumb.y + thumb.height / 2 - (label.y + label.height / 2))).toBeLessThan(1);
  expect(label.x).toBeGreaterThan(thumb.right);
  const bubble = await boxOf(scene.locator("[data-slot=slider-bubble-text]"));
  expect(bubble.right).toBeLessThan(thumb.x);
});

test("Enter takes over what was typed and leaves the caret there", async ({ page }) => {
  await openPage(page);
  const input = page.getByRole("textbox", { name: "Budget, exact value" });
  await input.fill("44");
  await expect(page.getByRole("slider", { name: "Budget" })).toHaveValue("200");
  await input.press("Enter");
  await expect(page.getByRole("slider", { name: "Budget" })).toHaveValue("40");
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("40");
});
