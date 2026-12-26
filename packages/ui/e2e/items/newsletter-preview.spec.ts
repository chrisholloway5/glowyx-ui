import { expect, type Locator, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "newsletter-preview", show: "block" };

/** How dark the darkest point of a line is, from 0 to 255. */
async function inkOf(page: Page, line: Locator): Promise<number> {
  await line.scrollIntoViewIfNeeded();
  const png = await line.screenshot({ scale: "css" });
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    context?.drawImage(image, 0, 0);
    const { data } = context?.getImageData(0, 0, image.width, image.height) ?? { data: [] };
    return Math.min(...Array.from(data, (value, at) => (at % 4 === 1 ? value : 255)));
  }, png.toString("base64"));
}

test("opens the letter from anywhere on its sheet", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const sheet = page.getByRole("article");
  const box = await sheet.boundingBox();
  await page.mouse.click((box?.x ?? 0) + 200, (box?.y ?? 0) + 220);
  await expect(page).toHaveURL(/#letter-41$/);

  await page
    .getByRole("listitem")
    .filter({ hasText: "Smoke" })
    .click({ position: { x: 5, y: 8 } });
  await expect(page).toHaveURL(/#letter-40$/);
});

test("turns the sheet only where there is room, and never past the page", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const turned = () =>
    page.getByRole("article").evaluate((sheet) => getComputedStyle(sheet).rotate !== "none");
  for (const width of [320, 390, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const content = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(content, `${width}`).toBeLessThanOrEqual(width);
    expect(await turned(), `${width}`).toBe(width >= 1024);
  }
});

test("cuts a long letter, and shows a short one whole", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const letter = { number: 1, sent: "2026-09-30", href: "#one", subject: "Hello" };
  const heights: number[] = [];
  for (const paragraphs of [["It is short."], Array(60).fill("Row after row of it. ".repeat(9))]) {
    await openPiece(page, show, { props: { latest: { ...letter, paragraphs } } });
    await expect(page.getByRole("link", { name: "Read number 1 to the end" })).toBeVisible();
    heights.push((await page.getByRole("article").boundingBox())?.height ?? 0);
  }
  expect(heights[0]).toBeLessThan(300);
  expect(heights[1]).toBeLessThan(720);
});

test("fades a letter that is cut, and never the last line of one that fits", {
  tag: "@engines",
}, async ({ page }) => {
  const letter = { number: 1, sent: "2026-09-30", href: "#one", subject: "Hello" };
  // Lines that never break, so that it fits by the same number in every font.
  for (const [width, most] of [
    [390, 7],
    [1280, 10],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    const inkOfLine = async (line: number, many: number) => {
      const paragraphs = Array.from({ length: many }, (_, at) => `Line ${at + 1}.`);
      await openPiece(page, show, { props: { latest: { ...letter, paragraphs } } });
      return inkOf(page, page.getByText(`Line ${line}.`, { exact: true }));
    };
    const plain = await inkOfLine(1, 2);
    expect(await inkOfLine(most, most), `${width}, whole`).toBeLessThan(plain + 20);
    // The same line is the last that can be seen: those after it are cut off.
    expect(await inkOfLine(most, most + 3), `${width}, cut`).toBeGreaterThan(plain + 80);
  }
});

test("lies on a sheet of its own height, however short the letter is", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const letter = { number: 1, sent: "2026-09-30", href: "#one", subject: "Hello" };
  await openPiece(page, show, { props: { latest: { ...letter, paragraphs: ["It is short."] } } });
  const [sheet, below] = await page
    .getByRole("article")
    .evaluate((element) => [
      (element as HTMLElement).offsetHeight,
      (element.previousElementSibling as HTMLElement).offsetHeight,
    ]);
  expect(below).toBe(sheet);
});
