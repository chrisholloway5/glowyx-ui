import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/theme-icon.fixture");

/** Which of its three drawings an icon shows, from what is painted. */
const shown = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((svg) => {
    const opacity = (slot: string) => {
      const part = svg.querySelector(`[data-slot=theme-icon-${slot}]`);
      return part ? Number(getComputedStyle(part).opacity) : 0;
    };
    if (opacity("system") === 1 && opacity("sky") === 0) return "system";
    if (opacity("system") !== 0 || opacity("sky") !== 1) return "between";
    if (opacity("rays") === 1 && opacity("shade") === 0) return "sun";
    return opacity("rays") === 0 && opacity("shade") === 1 ? "moon" : "between";
  });

const setDark = (page: Page, dark: boolean) =>
  page.evaluate((dark) => document.documentElement.classList.toggle("dark", dark), dark);

const settled = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(document.getAnimations().map(({ finished }) => finished));
  });

test("follows the page's class without props or script, and a named theme doesn't", async ({
  page,
}) => {
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  expect(await shown(page, "follows")).toBe("sun");
  expect(await shown(page, "next")).toBe("moon");
  expect(await shown(page, "in-a-dark-part")).toBe("moon");
  await setDark(page, true);
  await settled(page);
  expect(await shown(page, "follows")).toBe("moon");
  expect(await shown(page, "next")).toBe("sun");
  expect(await shown(page, "light")).toBe("sun");
  expect(await shown(page, "dark")).toBe("moon");
  expect(await shown(page, "system")).toBe("system");
});

test("is right in the first picture of a dark page", async ({ page }) => {
  await open(page, { dark: true });
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  expect(await shown(page, "follows")).toBe("moon");
});

test("follows the class of a theme that has no --glow-dark", async ({ page }) => {
  await open(page, { host: ":root, .dark { --glow-dark: initial }" });
  expect(await shown(page, "follows")).toBe("sun");
  await setDark(page, true);
  await settled(page);
  expect(await shown(page, "follows")).toBe("moon");
  expect(await shown(page, "next")).toBe("sun");
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("changes at once", async ({ page }) => {
    await open(page);
    await setDark(page, true);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(await shown(page, "follows")).toBe("moon");
  });
});
