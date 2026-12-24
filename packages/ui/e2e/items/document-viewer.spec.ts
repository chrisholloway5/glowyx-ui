import { expect, type Page, test } from "@playwright/test";
import type { DocumentViewerProps } from "../../src/components/ui/document-viewer.js";
import { fixture } from "../support.js";

const load = fixture("../items/document-viewer.fixture");

declare global {
  interface Window {
    showDocument: (props?: Partial<DocumentViewerProps>) => void;
  }
}

const sheet = (page: Page, number: number) =>
  page.getByRole("group", { name: `Page ${number} of 12`, exact: true });
const box = async (page: Page, number: number) => {
  const found = await sheet(page, number).boundingBox();
  if (!found) throw new Error(`Page ${number} has no box`);
  return found;
};
const scroller = (page: Page) => page.getByRole("group", { name: "Pages" });
const field = (page: Page) => page.getByRole("textbox", { name: "Page" });
/** Which part of a page's height stands at a height of the window. */
const partAt = async (page: Page, number: number, y: number) => {
  const { y: top, height } = await box(page, number);
  return (y - top) / height;
};

test("every page lies where the sums say, down to the last", { tag: "@engines" }, async ({
  page,
}) => {
  await load(page);
  await field(page).fill("12");
  await field(page).press("Enter");
  const frame = await scroller(page).boundingBox();
  if (!frame) throw new Error("The pages have no frame");
  // CSS alone sizes the pages, and our sums scroll to them: 16 px above it is the room between two.
  await expect.poll(async () => Math.abs((await box(page, 12)).y - frame.y - 16)).toBeLessThan(1);
  const { width, height } = await box(page, 12);
  expect(width / height).toBeCloseTo(0.8, 2);
  expect(width).toBeGreaterThan(560);
});

test("the wheel with Ctrl keeps the place under the pointer, and without scrolls", async ({
  page,
}) => {
  await load(page);
  await field(page).fill("3");
  await field(page).press("Enter");
  await page.mouse.move(200, 300);
  const before = await partAt(page, 3, 300);
  const { width } = await box(page, 3);
  await page.keyboard.down("Control");
  for (let turn = 0; turn < 4; turn += 1) await page.mouse.wheel(0, -100);
  await page.keyboard.up("Control");
  await expect.poll(async () => (await box(page, 3)).width).toBeGreaterThan(width * 2);
  expect(await partAt(page, 3, 300)).toBeCloseTo(before, 2);
  const { y } = await box(page, 3);
  await page.mouse.wheel(0, 120);
  await expect.poll(async () => (await box(page, 3)).y).toBeCloseTo(y - 120, 0);
});

test("a wider frame keeps the page in the middle of the view", async ({ page }) => {
  await load(page);
  await scroller(page).evaluate((element) => {
    element.scrollTop = 2400;
  });
  await expect(field(page)).toHaveValue("4");
  const frame = await scroller(page).boundingBox();
  if (!frame) throw new Error("The pages have no frame");
  const middle = frame.y + frame.height / 2;
  const before = await partAt(page, 4, middle);
  const { width } = await box(page, 4);
  await page.evaluate(() => {
    (document.getElementById("place") as HTMLElement).style.width = "400px";
  });
  await expect.poll(async () => (await box(page, 4)).width).toBeLessThan(width - 200);
  await expect.poll(() => partAt(page, 4, middle)).toBeCloseTo(before, 2);
  await expect(field(page)).toHaveValue("4");
});

test("words lie on those of the page, and are copied line by line", {
  tag: "@engines",
}, async ({ page }) => {
  await load(page);
  const line = sheet(page, 1).getByText("The evening readings");
  const paper = await box(page, 1);
  const words = await line.boundingBox();
  const scale = paper.width / 800;
  expect(words?.width).toBeCloseTo(500 * scale, 0);
  expect((words?.x ?? 0) - paper.x).toBeCloseTo(100 * scale, 0);
  const copied = await sheet(page, 1).evaluate((element) => {
    const selection = getSelection();
    selection?.selectAllChildren(element);
    return selection?.toString().trim();
  });
  expect(copied).toBe("The evening readings began in October\nand went on until March.");
});

test("turned pages lie in a box of their new shape", async ({ page }) => {
  await load(page);
  await page.getByRole("button", { name: "Turn right" }).click();
  await expect
    .poll(async () => {
      const { width, height } = await box(page, 1);
      return width / height;
    })
    .toBeCloseTo(1.25, 2);
  const [paper, picture] = [await box(page, 1), await sheet(page, 1).locator("img").boundingBox()];
  expect(picture?.x).toBeCloseTo(paper.x, 0);
  expect(picture?.width).toBeCloseTo(paper.width, 0);
});

test("a large page is reached to both sides from right to left", { tag: "@engines" }, async ({
  page,
}) => {
  await load(page, { dir: "rtl" });
  await page.evaluate(() => window.showDocument({ defaultZoom: "width", zoom: 2 }));
  await expect.poll(async () => (await box(page, 1)).width).toBe(1600);
  const frame = await scroller(page).boundingBox();
  if (!frame) throw new Error("The pages have no frame");
  const { x } = await box(page, 1);
  // The middle of the page stands in the middle of the frame.
  expect(Math.abs(x + 800 - (frame.x + frame.width / 2))).toBeLessThan(10);
});

test.describe("in a narrow frame", () => {
  test.use({ viewport: { width: 360, height: 700 } });

  test("the tools are in a menu, which works by keyboard", async ({ page }) => {
    await load(page);
    await page.evaluate(() => {
      (document.getElementById("place") as HTMLElement).style.width = "320px";
    });
    await expect(page.getByRole("button", { name: "Zoom in" })).toBeHidden();
    const { width } = await box(page, 1);
    await page.getByRole("button", { name: "More tools" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: "Zoom in" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await box(page, 1)).width).toBeGreaterThan(width);
    // It stays open, to press again.
    await expect(page.getByRole("menuitem", { name: "Zoom in" })).toBeFocused();
  });
});

test("one page at a time is turned over by keys", async ({ page }) => {
  await load(page);
  await page.evaluate(() => window.showDocument({ layout: "single", defaultZoom: "width" }));
  await scroller(page).focus();
  // The page is higher than the frame, so the first key scrolls it.
  await page.keyboard.press("PageDown");
  await expect
    .poll(() => scroller(page).evaluate((element) => element.scrollTop))
    .toBeGreaterThan(50);
  await expect(field(page)).toHaveValue("1");
  // The browser glides there, and would go on doing so.
  await expect(async () => {
    const top = await scroller(page).evaluate((element) => element.scrollTop);
    await page.waitForTimeout(100);
    expect(await scroller(page).evaluate((element) => element.scrollTop)).toBe(top);
  }).toPass();
  await scroller(page).evaluate((element) => {
    element.scrollTop = 10_000;
  });
  await page.keyboard.press("PageDown");
  await expect(field(page)).toHaveValue("2");
  await expect.poll(() => scroller(page).evaluate((element) => element.scrollTop)).toBe(0);
});
