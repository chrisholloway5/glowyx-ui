import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/product-card.fixture");
const card = (page: Page, name: string) => page.getByRole("article", { name });
const part = (scope: Locator, name: string) => scope.locator(`[data-slot=product-card-${name}]`);

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return box;
}

const hashOf = (page: Page) => page.evaluate(() => location.hash);

/** What a press in the middle of an element would reach. */
const reached = (locator: Locator) =>
  locator.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return document.elementFromPoint(left + width / 2, top + height / 2)?.textContent;
  });

test("the link covers the card, and the buttons lie above it", async ({ page }) => {
  await openPage(page);
  const short = card(page, "Short");
  for (const name of ["media", "badges", "footer"])
    expect(await reached(part(short, name))).toBe("Short");
  await short.hover();
  for (const name of ["Add", "Save"])
    expect(await reached(short.getByRole("button", { name }))).toBe(name);
  await short.getByRole("button", { name: "Add Short" }).click();
  expect(await hashOf(page)).toBe("");
  // By its place: the link lies over what is seen there.
  const { x, y } = await boxOf(part(short, "media"));
  await page.mouse.click(x + 40, y + 80);
  expect(await hashOf(page)).toBe("#opened");
});

test("the footers of a row line up, and a broken picture keeps its place", async ({ page }) => {
  await openPage(page);
  const names = ["Short", "A name", "Gone"];
  const footers = await Promise.all(names.map((name) => boxOf(part(card(page, name), "footer"))));
  expect(new Set(footers.map(({ y }) => y)).size).toBe(1);
  const title = await boxOf(part(card(page, "A name"), "title"));
  expect(title.height).toBe(40);
  await expect(card(page, "Gone").locator("[data-slot=image-placeholder]")).toBeVisible();
  const pictures = await Promise.all(names.map((name) => boxOf(part(card(page, name), "media"))));
  // To the tenth of a pixel: a third of the row's width isn't the same fraction for each card.
  expect(new Set(pictures.map(({ height }) => height.toFixed(1))).size).toBe(1);
});

test("a skeleton is as high as its card in each size", async ({ page }) => {
  await openPage(page);
  for (const size of ["sm", "md", "lg"]) {
    const pair = page.locator(`[data-size-pair=${size}]`);
    const real = await boxOf(pair.getByRole("article"));
    const wait = await boxOf(part(pair, "skeleton"));
    expect(wait.height, size).toBeCloseTo(real.height, 0);
  }
});

test("the second picture shows under the mouse and with the focus", async ({ page }) => {
  await openPage(page);
  const short = card(page, "Short");
  await expect(part(short, "second")).toHaveCount(0);
  await short.hover();
  await expect(part(short, "second")).toHaveCSS("opacity", "1");
  await page.mouse.move(0, 0);
  await expect(part(short, "second")).toHaveCSS("opacity", "0");
  await short.getByRole("link").focus();
  await page.keyboard.press("Shift");
  await expect(part(short, "second")).toHaveCSS("opacity", "1");
});

test("a button on demand comes with the mouse and with the focus", async ({ page }) => {
  await openPage(page);
  const short = card(page, "Short");
  await expect(part(short, "action")).toHaveCSS("opacity", "0");
  await short.hover();
  await expect(part(short, "action")).toHaveCSS("opacity", "1");
  await page.mouse.move(0, 0);
  await expect(part(short, "action")).toHaveCSS("opacity", "0");
  await short.getByRole("button", { name: "Save Short" }).focus();
  await expect(part(short, "action")).toHaveCSS("opacity", "1");
});

test("auto goes by the card's own width", async ({ page }) => {
  await openPage(page);
  const auto = card(page, "Auto");
  const above = await boxOf(part(auto, "media"));
  expect((await boxOf(part(auto, "body"))).y).toBeGreaterThanOrEqual(above.y + above.height);
  await page.locator("#resized").evaluate((box) => {
    box.style.width = "400px";
  });
  const beside = await boxOf(part(auto, "media"));
  expect((await boxOf(part(auto, "body"))).x).toBeGreaterThanOrEqual(beside.x + beside.width);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("the button always shows, and a tap doesn't ask for the second picture", async ({
    page,
  }) => {
    await openPage(page);
    const short = card(page, "Short");
    await expect(part(short, "action")).toHaveCSS("opacity", "1");
    await short.getByRole("button", { name: "Add Short" }).tap();
    await expect(part(short, "second")).toHaveCount(0);
  });
});
