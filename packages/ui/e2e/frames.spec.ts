import { expect, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

/** Reduced motion, so a popup is measured where it comes to rest. */
test.use({ contextOptions: { reducedMotion: "reduce" } });

const open = fixture("frames");

/** Presses the trigger with this name and gives back the popup it opens. */
async function popup(page: Page, trigger: string) {
  await page.getByRole("button", { name: trigger, exact: true }).click();
  const shown = page.locator('[role="dialog"], [role="alertdialog"]');
  await expect(shown).toBeVisible();
  await expect(shown).not.toHaveAttribute("data-starting-style");
  return shown;
}

test.describe("in forced colours", () => {
  /** Windows High Contrast, where the browser draws no shadows: a border is all that can show an edge. */
  test.use({ forcedColors: "active", viewport: { width: 1000, height: 700 } });

  for (const trigger of [
    "Dialog",
    "Alert dialog",
    "Drawer top",
    "Drawer right",
    "Drawer bottom",
    "Drawer left",
  ]) {
    test(`${trigger} has a line on every side, inside the screen`, async ({ page }) => {
      await open(page);
      const edges = await (await popup(page, trigger)).evaluate((el) => {
        const s = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        return {
          background: s.backgroundColor,
          sides: (["top", "right", "bottom", "left"] as const).map((side) => ({
            style: s.getPropertyValue(`border-${side}-style`),
            width: s.getPropertyValue(`border-${side}-width`),
            color: s.getPropertyValue(`border-${side}-color`),
          })),
          inside:
            box.left >= 0 &&
            box.top >= 0 &&
            box.right <= window.innerWidth &&
            box.bottom <= window.innerHeight,
        };
      });
      expect(edges.inside).toBe(true);
      for (const side of edges.sides) {
        expect(side).toMatchObject({ style: "solid", width: "1px" });
        expect(side.color).not.toBe(edges.background);
      }
    });
  }
});

test.describe("the corner close button", () => {
  for (const trigger of ["Dialog", "Two-line dialog", "Drawer right", "Two-line drawer"]) {
    test(`is level with the first line of the title: ${trigger}`, async ({ page }) => {
      await open(page);
      const box = await (await popup(page, trigger)).evaluate((el) => {
        const title = el.querySelector('[data-slot$="-title"]') as HTMLElement;
        const close = el.querySelector('[data-slot$="-close"]') as HTMLElement;
        const lineHeight = Number.parseFloat(getComputedStyle(title).lineHeight);
        const t = title.getBoundingClientRect();
        const c = close.getBoundingClientRect();
        return {
          lines: Math.round(t.height / lineHeight),
          titleLine: t.top + lineHeight / 2,
          close: c.top + c.height / 2,
          size: [c.width, c.height],
        };
      });
      expect(box.lines).toBe(trigger.startsWith("Two-line") ? 2 : 1);
      expect(box.size).toEqual([32, 32]);
      expect(Math.abs(box.titleLine - box.close)).toBeLessThanOrEqual(1);
    });
  }
});
