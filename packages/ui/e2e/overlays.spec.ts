import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

/** Reduced motion, so an overlay is measured where it comes to rest. */
test.use({ contextOptions: { reducedMotion: "reduce" } });

const open = fixture("overlays");

const overlay = (page: Page, name: string) =>
  page.locator("[role=dialog], [role=alertdialog]").and(page.getByLabel(name, { exact: true }));
const trigger = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const note = (page: Page, name: string) => page.getByLabel(`Note in ${name}`, { exact: true });
const toasts = (page: Page) => page.locator("[data-slot=toast]");
const backdrops = (page: Page) => page.locator("[data-slot$=-backdrop]");

/** Opens "Dialog > Drawer" from the Dialog it is in, and gives back the names, the outer one first. */
async function openAll(page: Page, name: string) {
  const outer = name.split(" > ")[0] as string;
  const names = outer === name ? [name] : [outer, name];
  for (const each of names) {
    await trigger(page, each).click();
    await expect(overlay(page, each)).toBeVisible();
  }
  return names;
}

async function middle(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not on screen");
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
}

for (const name of [
  "Dialog > Dialog",
  "Dialog > Alert Dialog",
  "Dialog > Drawer",
  "Alert Dialog > Alert Dialog",
  "Drawer > Dialog",
  "Drawer > Alert Dialog",
  "Drawer > Drawer",
]) {
  test(`${name}: the upper one dims the lower one, and Escape closes one at a time`, async ({
    page,
  }) => {
    await open(page);
    const [outer, inner] = (await openAll(page, name)) as [string, string];
    await expect(backdrops(page)).toHaveCount(2);
    // At the middle of the lower surface, from the top down: the upper backdrop is over it.
    const lower = await middle(overlay(page, outer));
    const painted = await page.evaluate(([x, y]) => {
      const [first, second] = document.querySelectorAll("[data-slot$=-content]");
      const backdrop = document.querySelectorAll("[data-slot$=-backdrop]")[1];
      return document.elementsFromPoint(x, y).flatMap((el) => {
        if (el === second) return "upper";
        if (el === backdrop) return "backdrop";
        return el === first ? "lower" : [];
      });
    }, lower);
    expect(painted.filter((part) => part !== "upper")).toEqual(["backdrop", "lower"]);
    expect(["backdrop", "upper"]).toContain(painted[0]);
    await page.keyboard.press("Escape");
    await expect(overlay(page, inner)).toHaveCount(0);
    await expect(backdrops(page)).toHaveCount(1);
    await expect(trigger(page, inner)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(backdrops(page)).toHaveCount(0);
    await expect(trigger(page, outer)).toBeFocused();
  });
}

for (const name of ["Dialog > Dialog", "Drawer > Dialog", "Dialog > Drawer"]) {
  test(`${name}: a press on the upper backdrop closes only the upper one`, async ({ page }) => {
    await open(page);
    const [outer, inner] = (await openAll(page, name)) as [string, string];
    await page.mouse.click(3, 3);
    await expect(overlay(page, inner)).toHaveCount(0);
    await expect(overlay(page, outer)).toBeVisible();
    await page.mouse.click(3, 3);
    await expect(overlay(page, outer)).toHaveCount(0);
  });
}

for (const name of [
  "Dialog",
  "Alert Dialog",
  "Drawer",
  "Popover",
  "Drawer > Dialog",
  "Dialog > Popover",
  "Popover > Dialog",
]) {
  test(`${name}: Escape in the toasts closes nothing behind them`, async ({ page }) => {
    await open(page);
    const names = await openAll(page, name);
    const field = note(page, name);
    await field.fill("typed");
    await page.evaluate(() => {
      window.show("First");
      window.show("Second");
    });
    await expect(toasts(page)).toHaveCount(2);
    // On the region round the toasts, where F6 goes first, it has nothing to close.
    await page.keyboard.press("F6");
    await expect(page.getByRole("region", { name: "Notifications" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(field).toBeVisible();
    await expect(toasts(page)).toHaveCount(2);
    // On a toast it closes that toast, and focus moves to the next one, then back.
    await page.keyboard.press("Tab");
    for (const left of [1, 0]) {
      await expect(page.locator("[data-slot=toast]:focus")).toHaveCount(1);
      await page.keyboard.press("Escape");
      await expect(toasts(page)).toHaveCount(left);
    }
    await expect(field).toBeFocused();
    await expect(field).toHaveValue("typed");
    // The next one is for the overlay again.
    await page.keyboard.press("Escape");
    await expect(overlay(page, name)).toHaveCount(0);
    await expect(overlay(page, names[0] as string)).toHaveCount(names.length - 1);
  });
}

for (const pointer of ["mouse", "touch"] as const) {
  test.describe(`with a ${pointer}`, () => {
    test.use({ hasTouch: pointer === "touch" });

    for (const name of ["Dialog", "Drawer", "Popover", "Dialog > Popover", "Popover > Dialog"]) {
      test(`${name}: a press on a toast keeps it open, with what was typed`, async ({ page }) => {
        await open(page);
        const names = await openAll(page, name);
        const field = note(page, name);
        await field.fill("typed");
        await page.evaluate(() => window.show("Not sent"));
        for (const part of ["toast-title", "toast-close"]) {
          const at = await middle(page.locator(`[data-slot=${part}]`));
          await (pointer === "touch" ? page.touchscreen.tap(...at) : page.mouse.click(...at));
          // Long enough for an overlay that closes to be gone.
          await page.waitForTimeout(300);
          for (const each of names) await expect(overlay(page, each)).toBeVisible();
          await expect(field).toHaveValue("typed");
        }
        await expect(toasts(page)).toHaveCount(0);
        // A press anywhere else still closes it.
        await (pointer === "touch" ? page.touchscreen.tap(3, 700) : page.mouse.click(3, 700));
        await expect(overlay(page, name)).toHaveCount(0);
      });
    }
  });
}
