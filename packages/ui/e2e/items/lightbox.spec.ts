import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("lightbox");
test.use({ viewport: { width: 1000, height: 700 } });

const popup = (page: Page) => page.getByRole("dialog", { name: "Photos" });
const picture = (page: Page) => page.locator("[data-current] [data-slot=lightbox-image]");
const trigger = (page: Page, name: string) => page.getByRole("link", { name });

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box.");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
}
/** Waits until nothing in the lightbox moves any more. */
const rest = (page: Page) =>
  expect
    .poll(() =>
      popup(page).evaluate(
        (el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length,
      ),
    )
    .toBe(0);
async function show(page: Page, name: string) {
  await trigger(page, name).click();
  await expect(popup(page)).toBeFocused();
  await rest(page);
}
async function drag(page: Page, from: [number, number], to: [number, number]) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 });
  await page.mouse.move(...to, { steps: 4 });
  // Slow at its end, so that only the way counts.
  await page.waitForTimeout(120);
  await page.mouse.move(...to);
  await page.mouse.up();
}

test("a picture grows out of the one that was pressed, and the focus comes back", async ({
  page,
}) => {
  await open(page, "Gallery");
  const small = await box(trigger(page, "Green").locator("img"));
  const start = await trigger(page, "Green").evaluate(async (link: HTMLElement) => {
    link.click();
    let animation: Animation | undefined;
    let element: Element | null = null;
    for (let tries = 0; !animation && tries < 100; tries++) {
      if (tries > 0) await new Promise((done) => setTimeout(done));
      element = document.querySelector("[data-current] [data-lightbox-fly]");
      [animation] = element?.getAnimations() ?? [];
    }
    if (!animation) throw new Error("Nothing flies.");
    animation.pause();
    animation.currentTime = 0;
    const { x, y, width, height } = (element as Element).getBoundingClientRect();
    animation.play();
    return { x: x + width / 2, y: y + height / 2, width, height };
  });
  expect(start.x).toBeCloseTo(small.x + small.width / 2, 0);
  expect(start.y).toBeCloseTo(small.y + small.height / 2, 0);
  // It covers the small one, and what is more is cut off.
  expect(start.height).toBeCloseTo(80, 0);
  expect(start.width).toBeGreaterThan(80);
  await rest(page);
  const large = await box(picture(page));
  expect(large.width).toBeGreaterThan(700);
  expect(large.width / large.height).toBeCloseTo(2, 1);

  await page.keyboard.press("ArrowLeft");
  await expect(picture(page)).toHaveAttribute("alt", "Red");
  await page.keyboard.press("Escape");
  await expect(popup(page)).toHaveCount(0);
  await expect(trigger(page, "Red")).toBeFocused();
});

test("leaves the focus where the page has put it meanwhile", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "LeadsOn");
  await trigger(page, "Red").click();
  await page.getByRole("button", { name: "Order a print" }).click();
  await expect(page.locator("[data-slot=lightbox-content]")).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "How many" })).toBeFocused();
});

test("opened again on its way back, a picture is large again", async ({ page }) => {
  await open(page, "Gallery");
  await show(page, "Red");
  const { width } = await box(picture(page));
  await page.keyboard.press("Escape");
  await page.evaluate(async () => {
    const flyer = document.querySelector("[data-current] [data-lightbox-fly]");
    while (!flyer?.getAnimations().length) await new Promise((done) => setTimeout(done));
    // The page rests by now, but an app opens it by itself.
    [...document.querySelectorAll("button")].find((el) => el.textContent === "Open again")?.click();
  });
  await rest(page);
  await expect(popup(page)).toBeVisible();
  expect((await box(picture(page))).width).toBeCloseTo(width, 0);
});

test("dragging moves on, and a short one springs back", async ({ page }) => {
  await open(page, "Gallery");
  await show(page, "Red");
  const before = await box(picture(page));
  await drag(page, [500, 350], [420, 352]);
  await rest(page);
  await expect(picture(page)).toHaveAttribute("alt", "Red");
  expect((await box(picture(page))).x).toBeCloseTo(before.x, 0);
  await drag(page, [700, 350], [250, 352]);
  await expect(picture(page)).toHaveAttribute("alt", "Green");
  await rest(page);
  expect((await box(picture(page))).x).toBeCloseTo(before.x, 0);
});

test("an enlarged picture is moved by a drag, and Escape first makes it fit", async ({ page }) => {
  await open(page, "Gallery");
  await show(page, "Red");
  const fits = await box(picture(page));
  await page.mouse.move(500, 380);
  await page.mouse.wheel(0, -400);
  await expect.poll(async () => (await box(picture(page))).width).toBeGreaterThan(fits.width * 1.2);
  await expect(page.getByRole("button", { name: "Zoom out" })).toBeVisible();
  await rest(page);
  const large = await box(picture(page));
  await drag(page, [500, 380], [440, 380]);
  await expect(picture(page)).toHaveAttribute("alt", "Red");
  await expect.poll(async () => (await box(picture(page))).x).toBeLessThan(large.x - 30);

  await page.keyboard.press("Escape");
  await expect
    .poll(async () => Math.round((await box(picture(page))).width))
    .toBe(Math.round(fits.width));
  await expect(popup(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(popup(page)).toHaveCount(0);
});

test("a turned picture still fits the window", async ({ page }) => {
  await open(page, "Gallery");
  await show(page, "Red");
  await page.getByRole("button", { name: "Rotate" }).click();
  await expect
    .poll(async () => {
      const { width, height } = await box(picture(page));
      return Math.round((height / width) * 10) / 10;
    })
    .toBe(2);
  await rest(page);
  const turned = await box(picture(page));
  expect(turned.y).toBeGreaterThanOrEqual(0);
  expect(turned.bottom).toBeLessThanOrEqual(700);
  expect(turned.height).toBeGreaterThan(500);
});

test("a small picture isn't drawn larger than it is, and a press beside it closes", async ({
  page,
}) => {
  await open(page, "Gallery");
  await show(page, "Small");
  const { width, height, right, bottom } = await box(picture(page));
  expect([Math.round(width), Math.round(height)]).toEqual([240, 160]);
  // From the picture out onto the ground: no press.
  await drag(page, [500, bottom - 40], [500, bottom + 40]);
  await expect(popup(page)).toBeVisible();
  await page.getByText("A small one").click();
  await expect(popup(page)).toBeVisible();
  await page.mouse.click(right + 60, bottom + 20);
  await expect(popup(page)).toHaveCount(0);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("nothing flies or slides", async ({ page }) => {
    await open(page, "Gallery");
    await trigger(page, "Red").click();
    await expect(popup(page)).toBeVisible();
    const moving = () =>
      popup(page).evaluate((el) =>
        el
          .getAnimations({ subtree: true })
          .flatMap((a) => (a.effect as KeyframeEffect).getKeyframes())
          .some((frame) => "translate" in frame || "scale" in frame || "transform" in frame),
      );
    expect(await moving()).toBe(false);
    await page.keyboard.press("ArrowRight");
    expect(await moving()).toBe(false);
  });
});
