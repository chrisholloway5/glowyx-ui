import { expect, type Locator, test } from "@playwright/test";
import { expectGoesOnFromPause, itemPage, testEffectPage, worstContrast } from "./page.js";

const { open } = itemPage("glow-border");
testEffectPage("glow-border", open, { scene: "Turning", continuous: true });

/** Where the light looks, in degrees from the top: 90 is the end side of left-to-right text. */
const angle = (root: Locator) =>
  root
    .locator("[data-glow-border-sheet]")
    .last()
    .evaluate((el) => {
      const { a, b } = new DOMMatrix(getComputedStyle(el).transform);
      return Math.round((Math.atan2(b, a) * 180) / Math.PI);
    });

test("goes on from where it was paused", async ({ page }) => {
  await expectGoesOnFromPause(page, await open(page, "Turning"));
});

test("lies on the element's border, and inside it where the element cuts off", async ({ page }) => {
  await open(page, "Shapes");
  const framed = page.getByTestId("framed");
  await expect
    .poll(async () => await framed.locator("[data-glowyx-glow-border]").boundingBox())
    .toEqual(await framed.boundingBox());
  const clipped = page.getByTestId("clipped").locator("[data-glowyx-glow-border]");
  await expect(clipped).toHaveCSS("inset", "0px");
  await expect(clipped).toHaveCSS("border-top-left-radius", "16px");
});

test("has the corners of the border again when the element no longer cuts off", async ({
  page,
}) => {
  const root = await open(page, "Opening");
  await expect(root).toHaveCSS("border-top-left-radius", "16px");
  await page.getByRole("button", { name: "Open" }).click();
  await expect(root).toHaveCSS("border-top-left-radius", "20px");
});

test("takes no room, and a sheet of light never makes the page scroll", async ({ page }) => {
  await page.setViewportSize({ width: 324, height: 400 });
  await open(page, "Words");
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(wide).toBe(324);
});

test("shines towards a pointer that is near, and rests at the top without one", async ({
  page,
}) => {
  const root = await open(page, "Pointed");
  await expect(root).toHaveAttribute("data-following", "");
  const { x, y, width, height } = (await root.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  await page.mouse.move(x + width + 100, y + height / 2);
  await page.mouse.move(x + width + 90, y + height / 2);
  expect(await angle(root)).toBe(0);
  await page.mouse.move(x + width + 40, y + height / 2);
  await expect.poll(() => angle(root)).toBe(90);
  await page.mouse.move(x - 40, y + height / 2, { steps: 5 });
  await expect.poll(() => angle(root)).toBe(-90);
  await page.mouse.move(0, 0);
  await expect.poll(() => angle(root)).toBe(0);
});

test("lights with the keyboard's focus inside, and with a pointer when asked", async ({ page }) => {
  const root = await open(page, "Field");
  await expect(root).toHaveCSS("opacity", "0");
  await page.getByText("Inside").click();
  await page.mouse.move(0, 0);
  await expect(root).toHaveCSS("opacity", "0");
  await page.getByText("Before").focus();
  await page.keyboard.press("Tab");
  await expect(root).toHaveCSS("opacity", "1");
  await page.keyboard.press("Shift+Tab");
  await expect(root).toHaveCSS("opacity", "0");
  const hovered = page.getByTestId("hovered");
  await hovered.hover();
  await expect(hovered.locator("[data-glowyx-glow-border]")).toHaveCSS("opacity", "1");
});

for (const dark of [false, true]) {
  test(`muted text stays readable beside it in ${dark ? "dark" : "light"} mode`, async ({
    page,
  }) => {
    await open(page, "Words", { dark });
    const words = page.getByTestId("words");
    const worst = await worstContrast(page, words, "var(--muted-foreground)", [0]);
    expect(worst).toBeGreaterThanOrEqual(4.5);
  });
}

test("is gone in forced colours and on paper", async ({ page }) => {
  const root = await open(page, "Pointed");
  await expect(root).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(root).toBeHidden();
  await page.emulateMedia({ media: "screen", forcedColors: "active" });
  await expect(root).toBeHidden();
});
