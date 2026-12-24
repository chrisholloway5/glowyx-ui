import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/waveform.fixture");
const place = (page: Page) => page.getByRole("status");

test("goes to the place that was pressed, and on with the keys", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const box = await page.locator("[data-slot=waveform-control]").boundingBox();
  expect(box).toMatchObject({ width: 400, height: 40 });
  if (!box) return;
  await page.mouse.click(box.x + 100, box.y + 5);
  await expect(place(page)).toHaveText("50");
  await page.keyboard.press("ArrowRight");
  await expect(place(page)).toHaveText("55");
  await page.keyboard.press("End");
  await expect(place(page)).toHaveText("200");
});

test("draws as many bars as fit, two pixels wide and up to the edge", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const drawing = page.locator("[data-slot=waveform-whole]").first();
  await expect
    .poll(() =>
      drawing.locator("path").evaluate((path) => path.getAttribute("d")?.split("M").length),
    )
    .toBe(101);
  // What is painted along the lowest line: 2px of a bar, 2px of nothing.
  const shot = (await page.locator("[data-slot=waveform-control]").screenshot()).toString("base64");
  const painted = await page.evaluate(async (shot) => {
    const image = new Image();
    image.src = `data:image/png;base64,${shot}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [image.width, image.height];
    const pen = canvas.getContext("2d");
    pen?.drawImage(image, 0, 0);
    const line = pen?.getImageData(0, image.height - 4, image.width, 1).data ?? [];
    let dark = 0;
    for (let i = 0; i < line.length; i += 4) dark += (255 - (line[i] ?? 255)) / 255;
    return dark / image.width;
  }, shot);
  expect(painted).toBeGreaterThan(0.1);
  expect(painted).toBeLessThan(0.45);
});

test("fills a height that is given to it, with the ruler inside", async ({ page }) => {
  await open(page);
  const tall = await page.getByTestId("tall").boundingBox();
  const ruler = await page.locator("[data-slot=waveform-ruler]").boundingBox();
  const picture = await page.locator("[data-slot=waveform-picture]").boundingBox();
  expect(tall?.height).toBe(120);
  expect((ruler?.y ?? 0) + (ruler?.height ?? 0)).toBeCloseTo((tall?.y ?? 0) + 120, 0);
  expect(picture?.height).toBeGreaterThan(80);
});

test("the live one asks for nothing while it is off the screen", async ({ page }) => {
  await open(page);
  const asked = () => page.evaluate(() => window.asked);
  await expect.poll(asked).toBeGreaterThan(5);
  await page.evaluate(() => window.scrollTo(0, 2500));
  await page.waitForTimeout(300);
  const before = await asked();
  await page.waitForTimeout(400);
  expect(await asked()).toBe(before);
});
