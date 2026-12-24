import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("photo-collage");

/** The size of the block and of each picture in it, in px. */
const sizes = (page: Page, name: string) =>
  page.getByTestId(name).evaluate((el) => {
    const size = (element: Element | null) => {
      const { width, height } = (element as Element).getBoundingClientRect();
      return [Math.round(width), Math.round(height)];
    };
    return {
      block: size(el.querySelector("ul")),
      photos: [...el.querySelectorAll("li img")].map(size),
    };
  });

test("the block keeps its shape, and the pictures fill it", async ({ page }) => {
  await open(page, "Counts");
  expect(await sizes(page, "480-2")).toEqual({
    block: [480, 270],
    photos: [
      [239, 270],
      [239, 270],
    ],
  });
  const three = await sizes(page, "480-3");
  expect(three.block).toEqual([480, 270]);
  expect(three.photos).toEqual([
    [239, 270],
    [239, 134],
    [239, 134],
  ]);
  const five = await sizes(page, "480-7");
  expect(five.block).toEqual([480, 270]);
  expect(five.photos.map(([width]) => width)).toEqual([239, 239, 159, 159, 159]);
  const feature = await sizes(page, "feature");
  expect(feature.photos[0]).toEqual([317, 270]);
  expect(feature.photos[3]).toEqual([155, 85]);
});

test("where it is narrow, three and five stand in one row of squares", async ({ page }) => {
  await open(page, "Counts");
  for (const count of [3, 5, 7]) {
    const { photos } = await sizes(page, `200-${count}`);
    for (const [width = 0, height = 0] of photos) expect(Math.abs(width - height)).toBeLessThan(4);
  }
  expect((await sizes(page, "200-4")).block).toEqual([200, 113]);
});

test("a photo with the focus shows it inside its own edges", async ({ page }) => {
  await open(page, "Counts");
  await page.keyboard.press("Tab");
  const button = page.getByRole("button", { name: "Photo 1" }).first();
  await expect(button).toBeFocused();
  const line = await button.evaluate((el) => {
    const { borderTopWidth, borderTopStyle, position } = getComputedStyle(el, "::after");
    return [borderTopWidth, borderTopStyle, position];
  });
  expect(line).toEqual(["3px", "solid", "absolute"]);
});
