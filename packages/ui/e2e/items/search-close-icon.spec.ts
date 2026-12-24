import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { fixture } from "../support.js";

const open = fixture("../items/search-close-icon.fixture");

const settled = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.allSettled(document.getAnimations().map(({ finished }) => finished));
  });

/** Which places of an icon's grid of 24 are inked. */
async function ink(page: Page, id: string, places: [number, number][]) {
  const { data, info } = await sharp(await page.getByTestId(id).screenshot())
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return places.map(([x, y]) => {
    const pixel =
      Math.floor((x / 24) * info.width) + Math.floor((y / 24) * info.height) * info.width;
    return (data[pixel * info.channels] ?? 255) < 128;
  });
}

/** On the ring, on the handle, in the middle of the glass, and on all four ends of the cross. */
const places: [number, number][] = [
  [3.5, 10.5],
  [19, 19],
  [10.5, 10.5],
  [7.5, 7.5],
  [17.9, 6.1],
  [6.1, 17.9],
];
const glass = [true, true, false, false, false, false];
const cross = [false, false, true, true, true, true];

test("the glass turns into a cross and leaves no dot of its ring", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  expect(await ink(page, "cross", places)).toEqual(glass);
  await page.getByRole("button").click();
  await settled(page);
  expect(await ink(page, "cross", places)).toEqual(cross);
  // Where the ring began and ended, beside the cross.
  expect(await ink(page, "cross", [[15.5, 13.4]])).toEqual([false]);
});

test("quick changes end in the state of the last one", async ({ page }) => {
  await open(page);
  await page.evaluate(async () => {
    const button = document.querySelector("button");
    for (let i = 0; i < 5; i++) {
      button?.click();
      await new Promise((done) => setTimeout(done, 40));
    }
  });
  await settled(page);
  expect(await ink(page, "cross", places)).toEqual(cross);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`the arrow points back in a page that runs ${dir}, and the glass stays as it is`, async ({
    page,
  }) => {
    await open(page, { dir });
    expect(await ink(page, "back", places)).toEqual(glass);
    await page.getByRole("button").click();
    await settled(page);
    // The shaft, and the head on either side.
    const head: [number, number][] = [
      [12, 12],
      [7, 9],
      [17, 9],
    ];
    expect(await ink(page, "back", head)).toEqual([true, dir === "ltr", dir === "rtl"]);
  });
}
