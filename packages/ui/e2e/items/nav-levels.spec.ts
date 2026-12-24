import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("nav-levels");

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const root = (page: Page) => page.getByRole("navigation", { name: "Shop" });

/** Once nothing in it moves any more. */
const settled = (page: Page) =>
  root(page).evaluate((nav) =>
    Promise.allSettled(nav.getAnimations({ subtree: true }).map(({ finished }) => finished)),
  );
const height = (page: Page) => root(page).evaluate((nav) => (nav as HTMLElement).offsetHeight);

test("a level keeps how far it was scrolled and what was typed in it", async ({ page }) => {
  await open(page, "Fill");
  const list = root(page).getByRole("list").first();
  await button(page, "Lamps").scrollIntoViewIfNeeded();
  const before = await list.evaluate((el) => el.scrollTop);
  expect(before).toBeGreaterThan(200);
  await button(page, "Lamps").click();
  await expect(button(page, "Back to Shop")).toBeFocused();
  await page.getByRole("textbox").fill("oak");
  await settled(page);
  await button(page, "Back to Shop").click();
  await expect(button(page, "Lamps")).toBeFocused();
  await settled(page);
  expect(await list.evaluate((el) => el.scrollTop)).toBe(before);
  await expect(button(page, "Lamps")).toBeInViewport({ ratio: 1 });
  await button(page, "Lamps").click();
  await expect(page.getByRole("textbox")).toHaveValue("oak");
});

test("Tab goes through the level in sight and on into the page", async ({ page }) => {
  await open(page, "Fill");
  await button(page, "Lamps").click();
  await expect(button(page, "Back to Shop")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Table lamps" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, "After")).toBeFocused();
  await expect(button(page, "Room 0")).toHaveCount(0);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`the level below waits at the end of the text, ${dir}`, async ({ page }) => {
    await open(page, "Fill", { dir });
    const at = (which: "first" | "last") =>
      page
        .locator("[data-slot=nav-levels-panel]")
        [which]()
        .evaluate((el) => el.getBoundingClientRect().left - (el.parentElement?.offsetLeft ?? 0));
    const end = dir === "ltr" ? 240 : -240;
    expect(await at("last")).toBe(end);
    await button(page, "Lamps").click();
    await settled(page);
    expect(await at("last")).toBe(0);
    expect(await at("first")).toBe(-end);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
      await page.evaluate(() => document.documentElement.clientWidth),
    );
  });
}

test("with height auto it is as high as its level, and quick presses don't queue", async ({
  page,
}) => {
  await open(page, "Auto");
  expect(await height(page)).toBe(320);
  await button(page, "Lamps").click();
  await settled(page);
  const low = await height(page);
  expect(low).toBeLessThan(200);
  await page.evaluate(() => {
    const press = (name: string) =>
      [...document.querySelectorAll("button")]
        .find((each) => !each.closest("[inert]") && each.textContent === name)
        ?.click();
    press("Back to Shop");
    setTimeout(() => press("Lamps"), 40);
  });
  await page.waitForTimeout(100);
  await settled(page);
  expect(await height(page)).toBe(low);
  await expect(button(page, "Back to Shop")).toBeFocused();
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("nothing slides", async ({ page }) => {
    await open(page, "Auto");
    await button(page, "Lamps").click();
    await expect(button(page, "Back to Shop")).toBeFocused();
    const running = await root(page).evaluate(
      (nav) =>
        nav
          .getAnimations({ subtree: true })
          .filter(({ effect }) => Number(effect?.getComputedTiming().duration) > 0).length,
    );
    expect(running).toBe(0);
  });
});
