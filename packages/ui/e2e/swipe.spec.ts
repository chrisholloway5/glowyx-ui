import { expect, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("swipe");

/** A phone, and reduced motion, so a drawer is measured where it comes to rest. */
test.use({
  contextOptions: { reducedMotion: "reduce" },
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 800 },
});

/** Opens the drawer on this side and gives back its popup. */
async function drawer(page: Page, side: string) {
  await open(page, { host: "body{margin:0}" });
  await page.evaluate(() => {
    const viewport = document.createElement("meta");
    viewport.name = "viewport";
    viewport.content = "width=device-width, initial-scale=1";
    document.head.append(viewport);
  });
  await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(390);
  await page.getByRole("button", { name: `Drawer ${side}` }).click();
  const popup = page.locator("[data-slot=drawer-content]");
  await expect(popup).toBeVisible();
  await expect(popup).not.toHaveAttribute("data-starting-style");
  return popup;
}

/**
 * Puts a finger on the middle of an element, slides it and lifts it. Gives back how far the
 * drawer had moved just before the lift.
 */
async function slide(
  page: Page,
  target: string,
  [right, down]: readonly [number, number],
  distance = 160,
) {
  const element = page.locator(target);
  await element.scrollIntoViewIfNeeded();
  const box = await element.boundingBox();
  const popup = page.locator("[data-slot=drawer-content]");
  const before = await popup.boundingBox();
  if (!box || !before) throw new Error(`${target} isn't drawn`);
  const cdp = await page.context().newCDPSession(page);
  const finger = (type: "touchStart" | "touchMove" | "touchEnd", moved: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        type === "touchEnd"
          ? []
          : [
              {
                x: box.x + box.width / 2 + right * moved,
                y: box.y + box.height / 2 + down * moved,
              },
            ],
    });
  await finger("touchStart", 0);
  for (let moved = 8; moved <= distance; moved += 8) await finger("touchMove", moved);
  const after = await popup.boundingBox();
  await finger("touchEnd", 0);
  if (!after) throw new Error("The drawer left before the finger did");
  return Math.round(Math.abs(after.x - before.x) + Math.abs(after.y - before.y));
}

const towards = { right: [1, 0], bottom: [0, 1], left: [-1, 0] } as const;

const slider = "[data-testid=slider] [data-slot=slider-thumb]";
const upright = "[data-testid=upright] [data-slot=slider-thumb]";
const plot = "[data-slot=line-chart-plot]";
const scrollbar = (orientation: string) =>
  `[data-slot=scroll-area-scrollbar][data-orientation=${orientation}] [data-slot=scroll-area-thumb]`;

test.describe("a finger in a drawer", () => {
  for (const [side, value] of [
    ["right", "100"],
    ["left", "0"],
  ] as const) {
    test(`drags a slider and not the ${side} drawer`, async ({ page }) => {
      const popup = await drawer(page, side);
      expect(await slide(page, slider, towards[side])).toBe(0);
      await expect(page.getByRole("slider", { name: "Price" })).toHaveValue(value);
      await expect(popup).toBeVisible();
    });

    test(`slides along a chart and leaves the ${side} drawer`, async ({ page }) => {
      const popup = await drawer(page, side);
      expect(await slide(page, plot, towards[side])).toBe(0);
      await expect(page.locator("[data-slot=line-chart-tooltip]")).toContainText(
        side === "right" ? "Day 12" : "Day 1",
      );
      await expect(popup).toBeVisible();
    });
  }

  test("drags a vertical slider and not the bottom drawer", async ({ page }) => {
    const popup = await drawer(page, "bottom");
    expect(await slide(page, upright, towards.bottom)).toBe(0);
    await expect(page.getByRole("slider", { name: "Volume" })).toHaveValue("0");
    await expect(popup).toBeVisible();
  });

  for (const [side, orientation] of [
    ["right", "horizontal"],
    ["bottom", "vertical"],
  ] as const) {
    test(`drags a ${orientation} scrollbar and not the ${side} drawer`, async ({ page }) => {
      const popup = await drawer(page, side);
      expect(await slide(page, scrollbar(orientation), towards[side])).toBe(0);
      const scrolled = await page
        .locator("[data-slot=scroll-area-viewport]")
        .evaluate((el) => el.scrollLeft + el.scrollTop);
      expect(scrolled).toBeGreaterThan(100);
      await expect(popup).toBeVisible();
    });
  }

  test("still swipes the drawer away from its text", async ({ page }) => {
    const popup = await drawer(page, "right");
    // Over half the drawer's width, so it closes however slow the finger is.
    expect(await slide(page, "[data-testid=text]", towards.right, 240)).toBeGreaterThan(200);
    await expect(popup).toHaveCount(0);
  });

  test("still pulls the bottom drawer down from a chart or a slider in it", async ({ page }) => {
    await drawer(page, "bottom");
    expect(await slide(page, slider, towards.bottom)).toBeGreaterThan(100);
    await expect(page.getByRole("slider", { name: "Price" })).toHaveValue("50");
    await expect(page.locator("[data-slot=drawer-content]")).not.toHaveAttribute("data-swiping");
    expect(await slide(page, plot, towards.bottom)).toBeGreaterThan(100);
  });
});
