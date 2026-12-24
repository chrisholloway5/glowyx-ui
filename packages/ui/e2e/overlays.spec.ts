import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

/** Reduced motion, so an overlay is measured where it comes to rest. */
test.use({ contextOptions: { reducedMotion: "reduce" } });

const open = fixture("overlays");

const overlay = (page: Page, name: string) =>
  page.locator("[role=dialog], [role=alertdialog]").and(page.getByLabel(name, { exact: true }));
const trigger = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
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
