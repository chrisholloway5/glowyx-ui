import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("locator-map");

const stage = (page: Page) => page.locator("[data-slot=locator-map-stage]");
const pin = (page: Page, name: string | RegExp) => stage(page).getByRole("button", { name });
const row = (page: Page, name: string) =>
  page.locator("[data-slot=locator-map-row-button]", { hasText: name });
const joined = "2 places: Bakery, Café";

async function boxOf(page: Page, name: string) {
  const box = await pin(page, name).boundingBox();
  if (!box) throw new Error(`${name} isn't drawn`);
  return box;
}

/** Where a point of the drawing, which is 600 by 400, is on the page. */
async function onPage(page: Page, x: number, y: number) {
  const box = await stage(page).boundingBox();
  if (!box) throw new Error("there is no map");
  return { x: box.x + (x / 600) * box.width, y: box.y + (y / 400) * box.height };
}

/** The tip of the pin and the middle of the dot are on their places. */
async function expectInPlace(page: Page) {
  const [mill, stall] = [await boxOf(page, "Mill shop"), await boxOf(page, "Market stall")];
  const [tip, middle] = [await onPage(page, 150, 100), await onPage(page, 40, 360)];
  expect(Math.abs(mill.x + mill.width / 2 - tip.x)).toBeLessThan(1);
  expect(Math.abs(mill.y + mill.height - tip.y)).toBeLessThan(1);
  expect(Math.abs(stall.x + stall.width / 2 - middle.x)).toBeLessThan(1);
  expect(Math.abs(stall.y + stall.height / 2 - middle.y)).toBeLessThan(1);
  return { mill, stall };
}

test("pins stand on their places, also on a page from right to left", async ({ page }) => {
  await open(page, "Still");
  const { stall } = await expectInPlace(page);
  expect(Math.min(stall.width, stall.height)).toBeGreaterThanOrEqual(24);
  await open(page, "RightToLeft");
  await expectInPlace(page);
});

test("enlarged, a pin keeps its size and its place, and pins that stood as one come apart", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Interactive");
  const before = await expectInPlace(page);
  await pin(page, joined).click();
  await expect(page.getByRole("dialog", { name: "2 places" }).getByRole("button")).toHaveText([
    "Bakery",
    "Café",
  ]);
  await page.keyboard.press("Escape");
  await expect(pin(page, joined)).toBeFocused();
  const closer = page.getByRole("button", { name: "Zoom in" });
  // 12 px apart at first, and 28 are needed.
  await closer.click();
  await closer.click();
  await expect(pin(page, "2, Bakery")).toBeVisible();
  await expect(pin(page, "3, Café")).toBeVisible();
  await expect(pin(page, joined)).toHaveCount(0);
  await expect(async () => {
    const after = await expectInPlace(page);
    expect(after.mill.width).toBeCloseTo(before.mill.width, 0);
    expect(after.mill.height).toBeCloseTo(before.mill.height, 0);
  }).toPass();
});

test("the focus stays with a place while its pin comes apart from another, and joins it again", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Interactive");
  const frame = page.locator("[data-slot=pan-zoom-frame]");
  await frame.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(pin(page, joined)).toBeFocused();
  // Somebody else's hand, or the other one: the wheel turns while the pin has the focus.
  await frame.hover({ position: { x: 300, y: 200 } });
  await page.keyboard.down("Control");
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -200);
  await expect(pin(page, "2, Bakery")).toBeFocused();
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 200);
  await expect(pin(page, joined)).toBeFocused();
  await page.keyboard.up("Control");
});

test("by keyboard: the map is enlarged and moved, and Tab brings a pin into view", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Interactive");
  const frame = page.locator("[data-slot=pan-zoom-frame]");
  await frame.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("+");
  await expect(pin(page, joined)).toHaveCount(0);
  for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowRight");
  await expect(pin(page, "Mill shop")).not.toBeInViewport();
  // The first pin of the list, wherever the map is.
  await page.keyboard.press("Tab");
  await expect(pin(page, "Mill shop")).toBeFocused();
  await expect(pin(page, "Mill shop")).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(pin(page, "3, Café")).toBeFocused();
  await expect(pin(page, "3, Café")).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Café" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(pin(page, "3, Café")).toBeFocused();
});

test("Tab brings a pin into view in a window that is lower than the map", async ({ page }) => {
  await page.setViewportSize({ width: 664, height: 300 });
  await open(page, "Interactive");
  const frame = page.locator("[data-slot=pan-zoom-frame]");
  await frame.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("+");
  for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowUp");
  for (const name of ["Mill shop", "2, Bakery", "3, Café", "Market stall"]) {
    await page.keyboard.press("Tab");
    await expect(pin(page, name)).toBeFocused();
    await expect(pin(page, name)).toBeInViewport({ ratio: 1 });
  }
});

test("a row brings its pin into view when it is out of it, and else leaves the map", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Interactive");
  const frame = page.locator("[data-slot=pan-zoom-frame]");
  const moved = () =>
    page.locator("[data-slot=pan-zoom-content]").evaluate((element) => element.style.transform);
  const start = await moved();
  await row(page, "Market stall").click();
  await expect(pin(page, "Market stall")).toHaveAttribute("aria-current", "true");
  await page.waitForTimeout(300);
  expect(await moved()).toBe(start);

  const closer = page.getByRole("button", { name: "Zoom in" });
  for (let i = 0; i < 3; i++) await closer.click();
  await expect(pin(page, "Market stall")).not.toBeInViewport();
  await row(page, "Market stall").click();
  await expect(pin(page, "Market stall")).toBeInViewport();
  await expect(async () => {
    const [inner, outer] = [await boxOf(page, "Market stall"), await frame.boundingBox()];
    if (!outer) throw new Error("there is no frame");
    expect(inner.x).toBeGreaterThanOrEqual(outer.x);
    expect(inner.y + inner.height).toBeLessThanOrEqual(outer.y + outer.height + 1);
  }).toPass();
  // It went there, and no closer.
  await expect.poll(moved).toContain("scale(3.375)");
});

test("the note opens with the keyboard, and Escape goes back to the pin", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Still");
  await pin(page, "Mill shop").focus();
  await page.keyboard.press("Enter");
  const note = page.getByRole("dialog", { name: "Mill shop" });
  await expect(note.getByRole("link", { name: "Directions" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(note).toHaveCount(0);
  await expect(pin(page, "Mill shop")).toBeFocused();
});

test("the world asks nobody for anything, and goes the short way over the date line", async ({
  page,
}) => {
  await open(page, "World");
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  const [suva, apia] = [await boxOf(page, "1, Suva"), await boxOf(page, "2, Apia")];
  expect(apia.x).toBeGreaterThan(suva.x);
  expect(apia.x - suva.x).toBeLessThan(200);
  await pin(page, "2, Apia").click();
  await expect(page.getByRole("dialog", { name: "Apia" })).toBeVisible();
  expect(asked).toEqual([]);
  expect(await page.locator("img, image, iframe, link[rel=stylesheet][href^=http]").count()).toBe(
    0,
  );
});

test("a picture lies under its pins, and a broken one leaves the list", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Picture");
  const frame = await stage(page).boundingBox();
  const picture = await page.locator("[data-slot=locator-map-picture] img").boundingBox();
  const dot = await boxOf(page, "Bakery");
  if (!frame || !picture) throw new Error("there is no picture");
  // Closed in to a third of it, and as wide as it is high in its own shape.
  expect(picture.width / frame.width).toBeCloseTo(3, 1);
  expect(picture.width / picture.height).toBeCloseTo(1.5, 1);
  // Where the red square of the picture is.
  expect(picture.x + picture.width * 0.75).toBeCloseTo(dot.x + dot.width / 2, 0);
  expect(picture.y + picture.height * 0.75).toBeCloseTo(dot.y + dot.height / 2, 0);

  await open(page, "Broken");
  await expect(row(page, "Mill shop")).toBeVisible();
  await expect(stage(page)).toHaveCount(0);
});

test("long names stay inside a phone of 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "Long");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const side = (name: string | RegExp) =>
    pin(page, name).locator("[data-slot=locator-map-pin-name]");
  await expect(side(/^Donau/)).toHaveAttribute("data-side", "none");
  await expect(side("Harbour")).toHaveAttribute("data-side", "left");
  await expect(side("Station")).toHaveAttribute("data-side", "right");
  await pin(page, /^Donau/).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
