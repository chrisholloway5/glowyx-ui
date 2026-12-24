import { expect, type Locator, test } from "@playwright/test";
import { itemPage, testEffectPage, worstContrast } from "./page.js";

const { open } = itemPage("hover-reveal");
testEffectPage("hover-reveal", open, { scene: "Plain" });

/** Whether any of the element can be seen inside its frame. */
const shows = (words: Locator) =>
  words.evaluate((el) => {
    const frame = el.closest("[data-glowyx-hover-reveal]")?.getBoundingClientRect();
    const { top, bottom, left, right } = el.getBoundingClientRect();
    const pane = el.closest("[data-hover-reveal-content]") as HTMLElement;
    const inside =
      !!frame &&
      top < frame.bottom &&
      bottom > frame.top &&
      left < frame.right &&
      right > frame.left;
    return inside && Number(getComputedStyle(pane).opacity) > 0.99;
  });

test("comes in under the pointer, and Escape puts it away until the next hover", async ({
  page,
}) => {
  const card = await open(page, "Plain");
  const words = page.getByText("Muted words");
  expect(await shows(words)).toBe(false);
  await card.hover();
  await expect.poll(() => shows(words)).toBe(true);
  await page.keyboard.press("Escape");
  await expect.poll(() => shows(words)).toBe(false);
  await page.mouse.move(0, 0);
  await card.hover();
  await expect.poll(() => shows(words)).toBe(true);
});

test("a link inside brings the content in, and the frame itself never scrolls", async ({
  page,
}) => {
  const card = await open(page, "Linked");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link")).toBeFocused();
  await expect(page.getByRole("link")).toBeInViewport({ ratio: 1 });
  expect(await card.evaluate((el) => el.scrollTop)).toBe(0);
  const [frame, link] = [await card.boundingBox(), await page.getByRole("link").boundingBox()];
  await expect
    .poll(async () => (await page.getByRole("link").boundingBox())?.y ?? 0)
    .toBeLessThan((frame?.y ?? 0) + (frame?.height ?? 0) - 16);
  expect(link).not.toBeNull();
});

test("long text under a line is a stop of its own, and scrolls inside the frame", async ({
  page,
}) => {
  const card = await open(page, "Unfolds");
  const text = page.getByRole("group", { name: "Title" });
  await page.keyboard.press("Tab");
  await expect(text).toBeFocused();
  await expect.poll(async () => (await text.boundingBox())?.height ?? 0).toBeGreaterThan(100);
  await page.keyboard.press("End");
  await expect.poll(() => text.evaluate((el) => el.scrollTop)).toBeGreaterThan(20);
  const [frame, inner] = [await card.boundingBox(), await text.boundingBox()];
  expect((inner?.y ?? 0) + (inner?.height ?? 0)).toBeLessThanOrEqual(
    (frame?.y ?? 0) + (frame?.height ?? 0) + 0.5,
  );
});

test("a frame too small for its words grows, and no more when it opens", async ({ page }) => {
  const card = await open(page, "Small");
  const height = async () => (await card.boundingBox())?.height ?? 0;
  await expect.poll(height).toBeGreaterThan(150);
  await expect(page.getByText("Boathouse")).toBeInViewport({ ratio: 1 });
  const before = await height();
  await page.keyboard.press("Tab");
  const room = page.locator("[data-hover-reveal-room]");
  await expect.poll(async () => (await room.boundingBox())?.height ?? 0).toBeGreaterThan(50);
  expect(await height()).toBe(before);
});

test("comes from the side the pointer came from, on a wide and on a tall card", async ({
  page,
}) => {
  await open(page, "Edges");
  const cards = page.locator("[data-glowyx-hover-reveal]");
  for (const i of [0, 1]) {
    const card = cards.nth(i);
    const { x, y, height } = (await card.boundingBox()) ?? { x: 0, y: 0, height: 0 };
    await page.mouse.move(x - 5, y + height * 0.4);
    await page.mouse.move(x + 3, y + height * 0.4);
    await expect(card.locator("[data-hover-reveal-content]")).toHaveAttribute("data-edge", "left");
    await expect.poll(() => shows(card.getByText("Muted words"))).toBe(true);
    await page.mouse.move(x + 20, y - 8, { steps: 4 });
    await expect(card.locator("[data-hover-reveal-content]")).toHaveAttribute("data-edge", "top");
  }
});

test("on paper the words stand under the picture", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  await open(page, "Plain");
  const picture = await page.locator("[data-hover-reveal-media]").boundingBox();
  const words = await page.getByText("Muted words").boundingBox();
  expect(words?.y ?? 0).toBeGreaterThanOrEqual((picture?.y ?? 0) + (picture?.height ?? 999));
});

test("reduced motion fades it in where it is", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const card = await open(page, "Plain");
  const words = page.getByText("Muted words");
  const before = await words.boundingBox();
  expect(await shows(words)).toBe(false);
  await card.hover();
  await expect.poll(() => shows(words)).toBe(true);
  expect(await words.boundingBox()).toEqual(before);
});

for (const dark of [false, true]) {
  test(`muted text is readable on the worst picture in ${dark ? "dark" : "light"} mode`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 500, height: 1100 });
    await open(page, "Scrims", { dark });
    for (const words of await page.getByText("Muted words").all()) {
      const worst = await worstContrast(page, words, "var(--muted-foreground)", [0]);
      expect(worst).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test.describe("on a device that can't hover", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 700 } });

  test("the content is there from the start, without a script too", async ({ page }) => {
    await open(page, "Plain", { hydrate: "never" });
    expect(await shows(page.getByText("Muted words"))).toBe(true);
  });

  test("a button brings it when asked, and takes it away", async ({ page }) => {
    await open(page, "Tap");
    const words = page.getByText("Muted words");
    expect(await shows(words)).toBe(false);
    const button = page.getByRole("button", { name: "About it" });
    await button.tap();
    await expect.poll(() => shows(words)).toBe(true);
    await button.tap();
    await expect.poll(() => shows(words)).toBe(false);
  });

  test("the first tap on a card that is a link follows it", async ({ page }) => {
    const card = await open(page, "WholeLink");
    await card.tap();
    await expect(page).toHaveURL(/#followed$/);
  });
});
