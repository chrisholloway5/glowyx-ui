import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("anchored-toast");

test.use({ contextOptions: { reducedMotion: "reduce" } });

const button = (page: Page) => page.getByRole("button", { name: "Pin" });
const message = (page: Page) => page.locator("[data-slot=anchored-toast]");

async function boxes(page: Page) {
  const [pill, pin] = [await message(page).boundingBox(), await button(page).boundingBox()];
  if (!pill || !pin) throw new Error("The message or its button isn't on the page.");
  return { pill, pin };
}

test("stands 6px over the middle of its button, where a second press still lands", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Middle");
  await button(page).click();
  await expect(message(page)).toHaveText("Pinned");
  const { pill, pin } = await boxes(page);
  expect(pill.y + pill.height).toBeCloseTo(pin.y - 6, 0);
  expect(Math.abs(pill.x + pill.width / 2 - (pin.x + pin.width / 2))).toBeLessThan(1.5);
  // Right on the message, which lies over nothing here, and then on the button.
  await page.mouse.click(pill.x + pill.width / 2, pill.y + pill.height / 2);
  await expect(page.locator("output")).toHaveText("1");
  await button(page).dblclick();
  await expect(page.locator("output")).toHaveText("3");
  await expect(message(page)).toHaveCount(1);
});

test("flips where there is no room, and wraps in a narrow window", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 200, height: 400 });
  await open(page, "AtTheTop");
  await button(page).click();
  await expect(message(page)).toBeInViewport({ ratio: 1 });
  const { pill, pin } = await boxes(page);
  expect(pill.y).toBeCloseTo(pin.y + pin.height + 6, 0);
  expect(pill.height).toBeGreaterThan(40);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(200);
});

test("follows its button while a box scrolls, and is gone with it", async ({ page }) => {
  await open(page, "InABoxThatScrolls");
  await button(page).click();
  const before = await boxes(page);
  const box = page.getByRole("region", { name: "List" });
  await box.evaluate((element) => element.scrollBy(0, 40));
  await expect.poll(async () => (await boxes(page)).pill.y).toBeCloseTo(before.pill.y - 40, 0);
  await box.evaluate((element) => element.scrollTo(0, 400));
  await expect(message(page)).toBeHidden();
  await box.evaluate((element) => element.scrollTo(0, 0));
  await expect(message(page)).toBeVisible();
});

test("an open tooltip on the button gives way, and is back afterwards", async ({ page }) => {
  await page.clock.install();
  await open(page, "WithATooltip");
  await page.keyboard.press("Tab");
  const tooltip = page.locator("[data-slot=tooltip-positioner]");
  await expect(tooltip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(message(page)).toBeVisible();
  await expect(tooltip).toBeHidden();
  await page.clock.fastForward("01:01");
  await expect(message(page)).toHaveCount(0);
  await expect(tooltip).toBeVisible();
});

test("lies over an open dialog, which stays open", async ({ page }) => {
  await open(page, "InADialog");
  await button(page).click();
  await expect(message(page)).toBeVisible();
  const above = await message(page).evaluate((element) => {
    // What is on top there, if the message took the pointer.
    element.style.pointerEvents = "auto";
    const { x, y, width, height } = element.getBoundingClientRect();
    const top = document.elementFromPoint(x + width / 2, y + height / 2);
    return element.contains(top);
  });
  expect(above).toBe(true);
  await expect(page.getByRole("dialog")).toBeVisible();
});
