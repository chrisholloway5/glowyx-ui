import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/figure.fixture");

const places = async (page: Page, name: string) => {
  const box = async (selector: string) => {
    const found = await page.getByTestId(name).locator(selector).boundingBox();
    if (!found) throw new Error(`${selector} in ${name} has no box`);
    return { ...found, bottom: found.y + found.height, right: found.x + found.width };
  };
  return { picture: await box("[data-testid=picture]"), caption: await box("figcaption") };
};

test("the caption names the figure", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("wide-beside").locator("figure")).toHaveAccessibleName(
    "The harbour at noon, seen from the end of the pier.",
  );
});

test("beside stacks by the width of the figure, not of the window", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const wide = await places(page, "wide-beside");
  expect(wide.caption.x).toBeGreaterThan(wide.picture.right);
  expect(wide.caption.bottom).toBeCloseTo(wide.picture.bottom, 0);
  expect(wide.caption.width).toBeGreaterThan(120);
  const narrow = await places(page, "narrow-beside");
  expect(narrow.caption.y).toBeGreaterThan(narrow.picture.bottom);
  expect(narrow.picture.width).toBeCloseTo(400, 0);
  expect(narrow.caption.width).toBeCloseTo(400, 0);
});

test("overlay lies on a wide picture only, and never with many words", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const wide = await places(page, "wide-overlay");
  expect(wide.caption.bottom).toBeCloseTo(wide.picture.bottom, 0);
  expect(wide.caption.height).toBeLessThan(wide.picture.height / 2);
  for (const name of ["narrow-overlay", "long-overlay"]) {
    const { picture, caption } = await places(page, name);
    expect(caption.y, name).toBeGreaterThan(picture.bottom);
  }
  await page.emulateMedia({ media: "print" });
  const printed = await places(page, "wide-overlay");
  expect(printed.caption.y).toBeGreaterThan(printed.picture.bottom);
});

test("the words of an overlay stay in the lower half of the flattest picture", async ({ page }) => {
  await open(page);
  const { picture, caption } = await places(page, "flat-overlay");
  expect(caption.bottom).toBeCloseTo(picture.bottom, 0);
  const top = await page
    .getByTestId("flat-overlay")
    .locator("figcaption")
    .evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect().top;
    });
  expect(top).toBeGreaterThan(picture.y + picture.height / 2);
});

test("the words of an overlay keep 4.5:1 on a white picture", async ({ page }) => {
  await open(page);
  const caption = page.getByTestId("wide-overlay").locator("figcaption");
  await expect(caption).toHaveCSS("color", "rgb(255, 255, 255)");
  const first = await caption.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element.firstChild as Node);
    const words = range.getBoundingClientRect();
    return { x: element.getBoundingClientRect().x + 4, y: words.top + 1 };
  });
  // The lightest place behind the words is at the top of the first line, left of where it begins.
  const picture = await page.screenshot({
    clip: { x: first.x, y: first.y, width: 1, height: 1 },
  });
  const grey = await page.evaluate(
    async (data) => {
      const bitmap = await createImageBitmap(await (await fetch(data)).blob());
      const canvas = new OffscreenCanvas(1, 1).getContext("2d");
      canvas?.drawImage(bitmap, 0, 0);
      return canvas?.getImageData(0, 0, 1, 1).data[0] ?? 255;
    },
    `data:image/png;base64,${picture.toString("base64")}`,
  );
  // #767676 is the lightest grey on which white has 4.5:1.
  expect(grey).toBeGreaterThan(0);
  expect(grey).toBeLessThanOrEqual(0x76);
});

test("full takes the width of its container and gives no sideways scroll", async ({ page }) => {
  await open(page);
  const box = async (name: string) =>
    (await page.getByTestId(name).boundingBox()) ?? { x: 0, width: 0 };
  const around = await box("page");
  const full = await box("full");
  expect(full.x).toBeCloseTo(around.x, 0);
  expect(full.width).toBeCloseTo(around.width, 0);
  expect((await box("wide")).width).toBeCloseTo(around.width * 0.75, 0);
  expect((await box("unset")).width).toBeCloseTo(around.width, 0);
  const scrolls = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });
  expect(scrolls).toBe(0);
});
