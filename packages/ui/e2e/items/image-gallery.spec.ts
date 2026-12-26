import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("image-gallery");
const everywhere = { tag: "@engines" };

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const slides = (page: Page) => page.locator("[data-slot=carousel-slide]");
const row = (page: Page) => page.locator("[data-slot=image-gallery-thumbnails]");
const view = (page: Page) => page.locator("[data-slot=carousel-viewport]");

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
}

/** The number of the slide that fills the stage, or none while two of them are in it. */
const onStage = (page: Page) =>
  view(page).evaluate((stage) => {
    const place = stage.getBoundingClientRect();
    return [...stage.children].findIndex(
      (slide) => Math.abs(slide.getBoundingClientRect().left - place.left - stage.clientLeft) < 2,
    );
  });

const tooWide = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test("a press shows the picture, and nothing below it moves", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await open(page, "Six");
  const buy = page.getByRole("button", { name: "Buy" });
  const before = await box(buy);
  for (const at of [2, 3, 6]) {
    await tab(page, `No. ${at}`).click();
    await expect.poll(() => onStage(page)).toBe(at - 1);
    expect(await box(buy)).toEqual(before);
  }
  const heights = await slides(page).evaluateAll((all) =>
    all.map((slide) => Math.round(slide.getBoundingClientRect().height)),
  );
  expect(new Set(heights).size).toBe(1);
});

test("a pointer that passes by changes nothing", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await open(page, "Six");
  for (const at of [2, 3, 4]) await tab(page, `No. ${at}`).hover();
  await expect(tab(page, "No. 1")).toHaveAttribute("aria-selected", "true");
  expect(await onStage(page)).toBe(0);
});

test(
  "the arrow keys lead through the thumbnails, also from right to left",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    await open(page, "Six", { dir: "rtl" });
    await tab(page, "No. 1").focus();
    await page.keyboard.press("ArrowLeft");
    await expect(tab(page, "No. 2")).toBeFocused();
    await expect(tab(page, "No. 2")).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("End");
    await expect(tab(page, "No. 6")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Buy" })).toBeFocused();
  },
);

test("a swipe moves the thumbnail that is chosen", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await open(page, "Six");
  // What a finger does in the end: the browser scrolls the stage, and it comes to rest.
  await view(page).evaluate((stage) => {
    stage.scrollLeft = stage.clientWidth * 2;
  });
  await expect(tab(page, "No. 3")).toHaveAttribute("aria-selected", "true");
  await expect(slides(page).nth(2)).not.toHaveAttribute("inert");
});

test("other pictures come at once, and a shared one stays", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await open(page, "Colours");
  const other = page.getByRole("button", { name: "Other colour" });
  await tab(page, "Box").click();
  await expect.poll(() => onStage(page)).toBe(3);
  await other.click();
  await expect(tab(page, "Box")).toHaveAttribute("aria-selected", "true");
  expect(await onStage(page)).toBe(0);
  await tab(page, "No. 2").click();
  await expect.poll(() => onStage(page)).toBe(2);
  await other.click();
  await expect(tab(page, "No. 1")).toHaveAttribute("aria-selected", "true");
  expect(await onStage(page)).toBe(0);
  await expect(page.locator("output")).toHaveText("3 0 2 0");
});

test("the row follows the choice without moving the page", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 700 });
  await open(page, "Many");
  await page.evaluate(() => window.scrollTo(0, 850));
  await tab(page, "No. 1").focus();
  const top = await page.evaluate(() => window.scrollY);
  const next = page.getByRole("button", { name: "Next picture" });
  // Not with the mouse, for which the page would be scrolled to it.
  for (let at = 0; at < 12; at++) await next.evaluate((button: HTMLElement) => button.click());
  const isInRow = async () => {
    const chosen = await box(page.getByRole("tab", { selected: true }));
    const around = await box(row(page));
    return chosen.x >= around.x && chosen.x + chosen.width <= around.x + around.width;
  };
  await expect(tab(page, "No. 13")).toHaveAttribute("aria-selected", "true");
  await expect.poll(isInRow).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(top);
});

test("a column of forty is as high as the picture", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await open(page, "Side");
  const [column, stage] = [await box(row(page)), await box(view(page))];
  // The rings have their room outside.
  expect(column.height).toBeCloseTo(stage.height + 8, 0);
  expect(column.x + column.width).toBeLessThan(stage.x);
  await tab(page, "No. 1").focus();
  await page.keyboard.press("ArrowDown");
  await expect(tab(page, "No. 2")).toBeFocused();
});

test("on a phone a count stands for the thumbnails", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "Six");
  await expect(row(page)).toBeHidden();
  await expect(page.getByText("1 of 6", { exact: true })).toBeVisible();
  await expect(page.getByRole("tabpanel")).toHaveCount(0);
  await expect(page.getByRole("group", { name: "1 of 6" })).toBeVisible();
  // Turned on its side it has room for them.
  await page.setViewportSize({ width: 800, height: 390 });
  await expect(row(page)).toBeVisible();
  await expect(page.getByText("1 of 6", { exact: true })).toBeHidden();
  await expect(page.getByRole("tabpanel", { name: "No. 1" })).toBeVisible();
});

test(
  "a press on the picture opens it large, and the focus comes back",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    await open(page, "Large");
    await tab(page, "No. 3").click();
    await expect.poll(() => onStage(page)).toBe(2);
    await view(page).click();
    const dialog = page.getByRole("dialog", { name: "Large" });
    await expect(dialog.getByRole("img", { name: "Picture number 3" })).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(tab(page, "No. 4")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("link", { name: "Enlarge" })).toBeFocused();
  },
);

test(
  "fills a column that centres it, with and without thumbnails",
  everywhere,
  async ({ page }) => {
    for (const width of [900, 400]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, "Centred");
      const galleries = page.locator("[data-slot=image-gallery]");
      // Without its padding.
      const column = await galleries
        .first()
        .evaluate((it) => (it.parentElement?.clientWidth ?? 0) - 32);
      await expect.poll(async () => (await box(galleries.first())).width).toBe(column);
      expect((await box(galleries.last())).width).toBe(column - 32);
      expect(await tooWide(page)).toBeLessThanOrEqual(0);
    }
  },
);

test(
  "keeps the thumbnails at the picture beside words that are longer",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    await open(page, "Beside");
    const [below, start] = [await box(view(page).first()), await box(view(page).last())];
    const [rowBelow, column] = [await box(row(page).first()), await box(row(page).last())];
    expect(rowBelow.y - (below.y + below.height)).toBeLessThan(12);
    expect(Math.abs(column.height - start.height)).toBeLessThan(12);
  },
);

test("a picture that fails says what it was, in the same room", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await open(page, "Broken");
  const lost = slides(page).first();
  await expect(lost.getByText("The lost one")).toBeVisible();
  const [first, second] = [await box(lost), await box(slides(page).nth(1))];
  expect(first.height).toBeCloseTo(second.height, 0);
  await expect(tab(page, "The lost one")).toBeVisible();
});

for (const scene of ["Six", "Side", "Many", "Large"]) {
  test(`${scene} fits into 220px and with large text`, async ({ page }) => {
    await page.setViewportSize({ width: 220, height: 700 });
    await open(page, scene);
    expect(await tooWide(page)).toBeLessThanOrEqual(0);
    await page.setViewportSize({ width: 320, height: 700 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    expect(await tooWide(page)).toBeLessThanOrEqual(0);
  });
}

for (const width of [320, 900]) {
  test(`the server's picture is as high as the first one at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page, "Six", { hydrate: "never" });
    const before = await box(page.locator("[data-slot=image-gallery]"));
    await open(page, "Six");
    expect(await box(page.locator("[data-slot=image-gallery]"))).toEqual(before);
  });
}
