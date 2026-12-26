import { expect, type Locator, type Page, test } from "@playwright/test";
import { leastContrast } from "./least-contrast.js";
import { openPiece } from "./page.js";

const tag = "@engines";
const show = { id: "hero-picture-full", show: "block" };
type Props = Readonly<Record<string, unknown>>;

const hero = (page: Page) => page.locator("[data-slot=hero]");
const words = (page: Page) => [
  hero(page).locator("h1"),
  hero(page).locator("[data-slot=hero-eyebrow]"),
  hero(page).locator("[data-slot=hero-text]"),
  hero(page).getByRole("link", { name: "What has come back" }),
  hero(page).locator("[data-part=credit] > span"),
];

/** The hero with a picture of one colour, or with one that never comes. */
async function open(
  page: Page,
  width: number,
  height: number,
  props: Props,
  colour: string | null,
) {
  await page.setViewportSize({ width, height });
  await openPiece(page, show, { props });
  // Its words alone: at the round corners of their ground the picture shows.
  await page.locator("[data-part=credit]").evaluate((credit) => {
    const line = document.createElement("span");
    line.append(...credit.childNodes);
    credit.append(line);
  });
  await page.evaluate((fill) => {
    const place = document.querySelector("[data-slot=hero] [role=img]")?.parentElement;
    if (!place) throw new Error("No picture");
    const picture = document.createElement("img");
    picture.alt = "Boats at the old quay";
    picture.src = fill
      ? `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="10"><rect width="16" height="10" fill="${fill}"/></svg>`)}`
      : "data:image/png;base64,AAAA";
    place.replaceChildren(picture);
  }, colour);
  if (colour) {
    await expect
      .poll(() =>
        page
          .locator("[data-slot=hero] img")
          .evaluate((img) => (img as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
  }
}

async function expectReadable(page: Page) {
  for (const part of words(page)) {
    expect(await leastContrast(page, part), String(part)).toBeGreaterThanOrEqual(4.5);
  }
}

for (const width of [320, 768, 1024, 1440]) {
  test(`can be read on a white and on a black picture at ${width}`, async ({ page }) => {
    for (const align of ["start", "center", "end"]) {
      await open(page, width, 800, { align }, "#fff");
      await expectReadable(page);
      await open(page, width, 800, { align, tone: "dark" }, "#000");
      await expectReadable(page);
    }
  });
}

test("can be read before the picture has come, and when it never comes", { tag }, async ({
  page,
}) => {
  for (const tone of ["light", "dark"]) {
    await open(page, 1280, 720, { tone }, null);
    await expectReadable(page);
  }
});

test("fills the window below a bar, and all of it under one", { tag }, async ({ page }) => {
  const heightOf = async () => Math.round((await hero(page).boundingBox())?.height ?? 0);
  await page.setViewportSize({ width: 1280, height: 720 });
  await openPiece(page, show);
  expect(await heightOf()).toBe(720 - 64);
  await openPiece(page, show, { props: { underHeader: true } });
  expect(await heightOf()).toBe(720);
});

test("grows with its words in a low window, and keeps the bar's room", { tag }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await openPiece(page, show, { props: { underHeader: true } });
  const eyebrow = await hero(page).locator("[data-slot=hero-eyebrow]").boundingBox();
  expect(eyebrow?.y).toBeGreaterThanOrEqual(64);
  const foot = async (box: Locator) => {
    const { y = 0, height = 0 } = (await box.boundingBox()) ?? {};
    return y + height;
  };
  expect(await foot(hero(page).locator("[data-part=credit]"))).toBeLessThan(await foot(hero(page)));
});

test("keeps inside a narrow window with a very long word", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const title = "Küstenüberschwemmungsgebietsverordnung";
  await openPiece(page, show, { props: { title, credit: title.repeat(2) } });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const right = await page.locator("h1").evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect().right;
  });
  expect(right).toBeLessThanOrEqual(320);
});

test("puts the words on a plain ground in forced colours", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await openPiece(page, show);
  const copy = hero(page).locator("[data-slot=hero-copy]");
  expect(await copy.evaluate((el) => getComputedStyle(el).backgroundColor)).toMatch(/^rgb\(/);
  await expect(copy.locator("[data-part=shade]")).toBeHidden();
});
