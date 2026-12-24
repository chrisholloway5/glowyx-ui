import { expect, type Page, test } from "@playwright/test";
import { effectPage, testEffectPage } from "./page.js";

const { open } = effectPage("click-burst");
testEffectPage("click-burst", open, { scene: "Save" });

const layers = (page: Page) => page.locator("[data-click-burst-layer]");

/** Opens a scene and stops the page's clock, so that nothing takes a burst away while it is looked at. */
async function openStill(page: Page, scene: string) {
  await page.clock.install();
  await open(page, scene);
  await page.clock.pauseAt(Date.now() + 60_000);
}

/** Lets the page's clock run until a burst is over, and expects it gone. */
async function finish(page: Page) {
  await page.clock.runFor(750);
  await expect(layers(page)).toHaveCount(0);
}

for (const [scene, what] of [
  ["NativeDialog", "a modal dialog"],
  ["Fixed", "a fixed box"],
  ["Absolute", "a box placed from further out"],
  ["Inline", "an inline element that can't clip"],
  ["Contents", "an element without a box that can't clip"],
] as const) {
  test(`shows a whole burst in ${what}`, async ({ page }) => {
    await openStill(page, scene);
    const button = page.getByRole("button");
    await button.click();
    await expect(button).toHaveText("Saved 1");
    const size = await layers(page).evaluateAll((all) =>
      all.map((el) => [(el as HTMLElement).style.width, (el as HTMLElement).style.height]),
    );
    expect(size).toHaveLength(1);
    // A dialog scrolls by itself, so there the burst does end at its edge.
    if (scene !== "NativeDialog") expect(size).toEqual([["128px", "128px"]]);
  });
}

for (const [scene, place] of [
  ["Corners", "page"],
  ["Corners", "panel"],
  ["FixedPanel", "panel"],
] as const) {
  const name = scene === "FixedPanel" ? "fixed panel" : place;
  test(`gives a ${name} no scrollbar when the button is in its corner`, async ({ page }) => {
    await open(page, scene);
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
  await openStill(page, "Save");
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
  await finish(page);
  for (const key of ["Enter", "Space"]) {
    await button.press(key);
    expect(await off(box.x + box.width / 2, box.y + box.height / 2)).toBeLessThan(1);
    await finish(page);
  }
  expect(await button.boundingBox()).toEqual(box);
});

test("answers a click on a label once", async ({ page }) => {
  await openStill(page, "Label");
  await page.getByText("Send me news").click();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await expect(layers(page)).toHaveCount(1);
});

test("answers a like but not an unlike", async ({ page }) => {
  await openStill(page, "Like");
  const like = page.getByRole("button", { name: "Like" });
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", "true");
  await expect(layers(page)).toHaveCount(1);
  await finish(page);
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", "false");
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
  await openStill(page, "Save");
  await page.getByRole("button").click();
  await expect(layers(page)).toHaveCount(1);
  expect(await layers(page).isVisible()).toBe(false);
});
