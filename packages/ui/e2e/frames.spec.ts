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

test.describe("with more in it than a short screen holds", () => {
  test.use({ viewport: { width: 360, height: 400 } });

  for (const trigger of [
    "Tall dialog",
    "Tall alert dialog",
    "Tall drawer top",
    "Tall drawer right",
    "Tall drawer bottom",
    "Tall drawer left",
  ]) {
    test(`${trigger} scrolls from its title to its last button, and the page stays still`, async ({
      page,
    }) => {
      await open(page);
      const shown = await popup(page, trigger);
      const pageAt = await page.evaluate(() => window.scrollY);
      const last = shown.getByRole("button", { name: "Accept" });
      if (trigger.startsWith("Tall drawer")) {
        const box = await shown.evaluate((el) => el.getBoundingClientRect().toJSON());
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.bottom).toBeLessThanOrEqual(400);
      }
      // Every side's drawer and every dialog covers this point.
      await page.mouse.move(180, 200);
      // A dialog opens with its button in focus, so at its end.
      await page.mouse.wheel(0, -3000);
      await expect(shown.getByRole("heading", { name: "Terms" })).toBeInViewport({ ratio: 1 });
      await expect(last).not.toBeInViewport();
      await page.waitForTimeout(600);
      await page.mouse.wheel(0, 3000);
      await expect(last).toBeInViewport({ ratio: 1 });
      // At the end, a new turn of the wheel must not go on to the page behind.
      await page.waitForTimeout(600);
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => window.scrollY)).toBe(pageAt);
    });
  }
});

interface Box {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

test.describe("a drawer", () => {
  test.use({ viewport: { width: 1000, height: 700 } });

  // Which part of the screen each one fills, and whether a box is wholly past its edge.
  const places: Record<string, { rests: Partial<Box>; isPast: (box: Box) => boolean }> = {
    top: { rests: { top: 0, left: 0, right: 1000 }, isPast: (box) => box.bottom <= 0 },
    right: { rests: { top: 0, right: 1000, bottom: 700 }, isPast: (box) => box.left >= 1000 },
    bottom: { rests: { left: 0, right: 1000, bottom: 700 }, isPast: (box) => box.top >= 700 },
    left: { rests: { top: 0, left: 0, bottom: 700 }, isPast: (box) => box.right <= 0 },
  };
  for (const [side, { rests, isPast }] of Object.entries(places)) {
    test(`with side ${side} rests at that edge, and comes and goes past it`, async ({ page }) => {
      await open(page);
      // Where the drawer is drawn when it starts to open, and where it goes when it closes: with
      // reduced motion nothing is in between.
      await page.evaluate(() => {
        const ends: Record<string, DOMRect> = {};
        Object.assign(window, { ends });
        new MutationObserver(() => {
          const drawer = document.querySelector("[data-slot=drawer-content]");
          for (const end of ["data-starting-style", "data-ending-style"])
            if (drawer?.hasAttribute(end)) ends[end] ??= drawer.getBoundingClientRect();
        }).observe(document.body, { childList: true, subtree: true, attributes: true });
      });
      const drawer = await popup(page, `Drawer ${side}`);
      const ends = () =>
        page.evaluate(() => (window as unknown as { ends: Record<string, Box> }).ends);
      const box: Box = await drawer.evaluate((el) => el.getBoundingClientRect().toJSON());
      expect(box).toMatchObject(rests);
      expect(isPast(box)).toBe(false);
      const start = (await ends())["data-starting-style"] as Box;
      expect(isPast(start), `it starts at ${JSON.stringify(start)}`).toBe(true);
      await page.keyboard.press("Escape");
      await expect(drawer).toHaveCount(0);
      const end = (await ends())["data-ending-style"] as Box;
      expect(isPast(end), `it ends at ${JSON.stringify(end)}`).toBe(true);
    });
  }
});
