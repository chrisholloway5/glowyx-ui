import { expect, type Locator, test } from "@playwright/test";
import { openPiece } from "./page.js";

const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return box;
};

test("has the text beside the portrait, and under it on a phone", { tag: "@engines" }, async ({
  page,
}) => {
  const face = page.locator("[data-slot=person-media]");
  const text = page.getByText("Ines took over a boat shed");
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, { id: "article-author", show: "block" });
  let [picture, words] = await Promise.all([boxOf(face), boxOf(text)]);
  expect(picture.width).toBeCloseTo(72, 1);
  expect(picture.height).toBeCloseTo(72, 1);
  expect(words.x).toBeGreaterThan(picture.x + picture.width);

  await page.setViewportSize({ width: 390, height: 800 });
  [picture, words] = await Promise.all([boxOf(face), boxOf(text)]);
  expect(words.x).toBeCloseTo(picture.x, 1);
  expect(words.y).toBeGreaterThan(picture.y + picture.height - 1);
});

test("goes from right to left, and has room at 320 px", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPiece(page, { id: "article-author", show: "block" }, { dir: "rtl" });
  const [picture, name] = await Promise.all([
    boxOf(page.locator("[data-slot=person-media]")),
    boxOf(page.getByRole("heading", { name: "Ines Haddad" })),
  ]);
  expect(name.x + name.width).toBeLessThanOrEqual(picture.x);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("each link is a stop with a name, large enough for a finger", { tag: "@engines" }, async ({
  page,
}) => {
  await openPiece(page, { id: "article-author", show: "block" });
  const links = page.getByRole("complementary", { name: "About the author" }).getByRole("link");
  await expect(links).toHaveText([
    "Ines Haddad",
    "Ines's website",
    "What the tide brings to a workshop",
    "Forty coats of varnish, and why the last one failed",
  ]);
  for (const link of await links.all()) {
    expect((await boxOf(link)).height).toBeGreaterThanOrEqual(24);
  }
});
