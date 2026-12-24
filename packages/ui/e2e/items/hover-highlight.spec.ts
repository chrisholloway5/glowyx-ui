import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("hover-highlight");

const pane = (page: Page) => page.locator("[data-hover-highlight-pane]");
const item = (page: Page, name: string) => page.getByRole("button", { name });
const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("No box");
  return found;
};

/** Waits until the pane lies on an item, with the item's corners. */
async function expectOn(page: Page, name: string) {
  const want = await box(item(page, name));
  await expect
    .poll(async () => {
      const now = await box(pane(page));
      return Math.max(
        ...(["x", "y", "width", "height"] as const).map((k) => Math.abs(now[k] - want[k])),
      );
    })
    .toBeLessThan(0.6);
  const corners = await item(page, name).evaluate((el) => getComputedStyle(el).borderRadius);
  await expect(pane(page)).toHaveCSS("border-radius", corners);
  await expect(pane(page)).toHaveCSS("opacity", "1");
}

const moving = (page: Page) =>
  pane(page).evaluate((el) =>
    el.getAnimations().map((a) => (a as CSSTransition).transitionProperty),
  );

test("rests on the current item, glides to the pointer and comes back", async ({ page }) => {
  await open(page, "Current");
  await expectOn(page, "Projects");
  expect(await moving(page)).toEqual([]);
  await item(page, "Billing").hover();
  await expect.poll(() => moving(page)).toContain("transform");
  await expectOn(page, "Billing");
  await page.mouse.move(2, 2);
  await expectOn(page, "Projects");
  await item(page, "Team").click();
  await page.mouse.move(2, 2);
  await expectOn(page, "Team");
});

test("follows the keyboard, and lies behind the words", async ({ page }) => {
  await open(page, "Current");
  await page.keyboard.press("Tab");
  await expectOn(page, "Overview");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expectOn(page, "Team");
  const { x, y, width, height } = await box(item(page, "Team"));
  const top = await page.evaluate(
    ([left, up]) => document.elementFromPoint(left as number, up as number)?.textContent,
    [x + width / 2, y + height / 2],
  );
  expect(top).toBe("Team");
});

test("appears in place the first time", async ({ page }) => {
  await open(page, "Free");
  await expect(pane(page)).toHaveCount(0);
  await item(page, "Team").hover();
  await expect(pane(page)).toHaveAttribute("data-shown", "");
  expect(await moving(page)).not.toContain("transform");
  await expectOn(page, "Team");
});

test("goes along when the items wrap, and when a box inside is scrolled", async ({ page }) => {
  await open(page, "Free");
  await item(page, "Overview").hover();
  await item(page, "Billing").focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expectOn(page, "Billing");
  const before = await box(pane(page));
  await page.setViewportSize({ width: 380, height: 600 });
  await expect.poll(async () => (await box(pane(page))).y).toBeGreaterThan(before.y + 30);
  await expectOn(page, "Billing");
  await page.getByTestId("scroller").evaluate((el) => {
    el.scrollTop = 25;
  });
  await expectOn(page, "Billing");
});

test("lies in the same place before a script has run", async ({ page }) => {
  await open(page, "Current", { hydrate: "never" });
  await expect(pane(page)).toHaveCount(0);
  expect(await item(page, "Projects").evaluate((el) => getComputedStyle(el).boxShadow)).toContain(
    "inset",
  );
});

test("takes over from the current item without a flicker", async ({ page }) => {
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    const look = () => {
      const drawn = document.querySelector("[data-hover-highlight-pane]");
      if (drawn) seen.push(getComputedStyle(drawn).opacity);
      requestAnimationFrame(look);
    };
    look();
  });
  await open(page, "Current");
  await expectOn(page, "Projects");
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect([...new Set(seen)]).toEqual(["1"]);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("is at the new item at once", async ({ page }) => {
    await open(page, "Current");
    await item(page, "Billing").hover();
    await expect
      .poll(async () => (await box(pane(page))).x)
      .toBeCloseTo((await box(item(page, "Billing"))).x, 0);
    expect(await moving(page)).not.toContain("transform");
  });
});
