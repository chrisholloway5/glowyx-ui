import { expect, type Page, test } from "@playwright/test";
import { effectPage, testEffectPage } from "./page.js";

const { open } = effectPage("click-burst");
testEffectPage("click-burst", open, { scene: "Save" });

const layers = (page: Page) => page.locator("[data-click-burst-layer]");

for (const place of ["page", "panel"]) {
  test(`gives a ${place} no scrollbar when the button is in its corner`, async ({ page }) => {
    await open(page, "Corners");
    const found = await page.getByTestId(place).evaluate(async (el, whole) => {
      const scroller = whole ? document.documentElement : el;
      const read = () => `${scroller.scrollWidth} × ${scroller.scrollHeight}`;
      const buttons = el.querySelectorAll("button");
      const button = buttons[buttons.length - 1] as HTMLElement;
      const { right, bottom } = button.getBoundingClientRect();
      const before = read();
      button.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          detail: 1,
          clientX: right - 2,
          clientY: bottom - 2,
        }),
      );
      const during = new Set<string>();
      let beads = 0;
      const start = performance.now();
      while (performance.now() - start < 1000) {
        await new Promise(requestAnimationFrame);
        during.add(read());
        beads = Math.max(beads, document.querySelectorAll("[data-click-burst-bead]").length);
      }
      return { grew: [...during].filter((size) => size !== before), beads };
    }, place === "page");
    expect(found).toEqual({ grew: [], beads: 18 });
    await expect(layers(page)).toHaveCount(0);
  });
}

test("lets 40 fast clicks through, shows six bursts at most, and leaves nothing", async ({
  page,
}) => {
  await open(page, "Save");
  const box = await page.getByRole("button").boundingBox();
  if (!box) throw new Error("The button has no box");
  const most = page.evaluate(async () => {
    let most = 0;
    const start = performance.now();
    while (performance.now() - start < 2500) {
      await new Promise(requestAnimationFrame);
      most = Math.max(most, document.querySelectorAll("[data-click-burst-layer]").length);
    }
    return most;
  });
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 40; i++) {
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(20);
  }
  await expect(page.getByRole("button")).toHaveText("Saved 40");
  const seen = await most;
  expect(seen).toBeGreaterThan(1);
  expect(seen).toBeLessThanOrEqual(6);
  await page.waitForTimeout(900);
  await expect(layers(page)).toHaveCount(0);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("starts where the pointer is, or in the middle of the button for a key", async ({ page }) => {
  await open(page, "Save");
  const button = page.getByRole("button");
  const box = await button.boundingBox();
  if (!box) throw new Error("The button has no box");
  /** How far the beads start from a point of the window, in pixels. */
  const off = async (px: number, py: number) => {
    const [x = 0, y = 0] = await layers(page).evaluate((el) => {
      const { x, y } = el.getBoundingClientRect();
      const css = (name: string) =>
        Number.parseFloat(getComputedStyle(el).getPropertyValue(`--glowyx-click-burst-${name}`));
      return [x + css("x"), y + css("y")];
    });
    return Math.hypot(x - px, y - py);
  };
  await page.mouse.click(box.x + 9, box.y + 7);
  expect(await off(box.x + 9, box.y + 7)).toBeLessThan(1);
  await expect(layers(page)).toHaveCount(0);
  for (const key of ["Enter", "Space"]) {
    await button.press(key);
    expect(await off(box.x + box.width / 2, box.y + box.height / 2)).toBeLessThan(1);
    await expect(layers(page)).toHaveCount(0);
  }
  expect(await button.boundingBox()).toEqual(box);
});

test("answers a click on a label once, and a like but not an unlike", async ({ page }) => {
  await open(page, "Label");
  await page.getByText("Send me news").click();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await expect(layers(page)).toHaveCount(1);
  await open(page, "Like");
  const like = page.getByRole("button", { name: "Like" });
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", "true");
  await expect(layers(page)).toHaveCount(1);
  await expect(layers(page)).toHaveCount(0);
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", "false");
  // Looked at once: a burst would be gone before a repeated look gives up.
  expect(await layers(page).count()).toBe(0);
});

test("adds nothing under reduced motion, and shows nothing in forced colours", async ({
  page,
  browserName,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Save");
  await page.getByRole("button").click();
  await expect(page.getByRole("button")).toHaveText("Saved 1");
  expect(await layers(page).count()).toBe(0);
  if (browserName === "webkit") return; // It has no forced colours.
  await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "active" });
  await open(page, "Save");
  await page.getByRole("button").click();
  await expect(layers(page)).toHaveCount(1);
  expect(await layers(page).isVisible()).toBe(false);
});
