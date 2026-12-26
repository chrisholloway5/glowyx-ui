import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, dir?: "rtl", props?: Readonly<Record<string, unknown>>) =>
  openPiece(page, { id: "features-services", show: "block" }, { dir, props });

const place = async (page: Page, text: string) => {
  const box = await page.locator("#gardens").getByText(text, { exact: true }).boundingBox();
  if (!box) throw new Error(`${text} isn't there`);
  return { ...box, middle: box.y + box.height / 2, end: box.x + box.width };
};

test("name and price share a line, and part where there is no room for both", { tag }, async ({
  page,
}) => {
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    const [name, price] = [await place(page, "Whole gardens"), await place(page, "€14,800")];
    expect(Math.abs(name.middle - price.middle), `${width} px`).toBeLessThan(8);
    expect(price.x, `${width} px`).toBeGreaterThan(name.x);
  }
  await page.setViewportSize({ width: 220, height: 800 });
  const [name, price] = [await place(page, "Whole gardens"), await place(page, "€14,800")];
  expect(price.y).toBeGreaterThan(name.y + name.height - 1);
});

test("the head stands on the columns of the rows", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const box = async (text: string) => {
    const found = await page.getByText(text).first().boundingBox();
    if (!found) throw new Error(`${text} isn't there`);
    return found;
  };
  const [title, words, button] = [
    await box("Five things we are asked for"),
    await box("A price is for the drawing"),
    await box("Tell us about the place"),
  ];
  const [name, text] = [await box("Whole gardens"), await box("From the first walk")];
  const list = await page.locator("#gardens").boundingBox();
  expect(title.x).toBeCloseTo(name.x, 0);
  expect(words.x).toBeCloseTo(text.x, 0);
  // The button stands over the prices, at the end of the title's line.
  expect(button.x + button.width).toBeCloseTo((list?.x ?? 0) + (list?.width ?? 0), 0);
  expect(Math.abs(button.y + button.height - title.y - title.height)).toBeLessThan(8);
});

test("a long label of the button leaves the text beside it its room", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  const label = "Erzählen Sie uns von dem Ort, an dem es stehen soll";
  await open(page, undefined, { contact: { label, href: "/ort" } });
  const words = await page.getByText("A price is for the drawing").boundingBox();
  expect(words?.width).toBeGreaterThan(240);
  const button = await page.getByRole("link", { name: label }).boundingBox();
  const row = await page.locator("#gardens").boundingBox();
  expect(button?.x).toBeGreaterThan((words?.x ?? 0) + (words?.width ?? 0));
  expect((button?.x ?? 0) + (button?.width ?? 0)).toBeCloseTo((row?.x ?? 0) + (row?.width ?? 0), 0);
});

test("the whole row opens its link, and a row's own place is in the address", { tag }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  // The link's surface lies over the words, so a press on them is one on the link.
  const words = await page.getByText("From the first walk across the lawn").boundingBox();
  await page.mouse.click((words?.x ?? 0) + 40, (words?.y ?? 0) + 10);
  await expect(page).toHaveURL(/#whole-gardens$/);
  await page.evaluate(() => {
    location.hash = "second-opinion";
  });
  await expect(page.locator("#second-opinion")).toBeInViewport({ ratio: 1 });
});

test("the arrow points and moves the way people read", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const dir of [undefined, "rtl"] as const) {
    // Away from the row, where it still lies from the page before.
    await page.mouse.move(0, 0);
    await open(page, dir);
    const arrow = page.locator("#rooms svg");
    const before = (await arrow.boundingBox())?.x ?? 0;
    await page.locator("#rooms").hover();
    const way = dir === "rtl" ? -1 : 1;
    await expect.poll(async () => ((await arrow.boundingBox())?.x ?? 0) - before).toBe(4 * way);
  }
});
