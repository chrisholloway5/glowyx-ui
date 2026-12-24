import { expect, type Page, test } from "@playwright/test";
import { itemPage, picture, testEffectPage } from "./page.js";

const { open } = itemPage("click-burst");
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

/** Holds the burst at `ms` of its own clock, and reads what it shows there. */
const at = (page: Page, ms: number) =>
  layers(page).evaluate((layer, ms) => {
    const all = layer.getAnimations({ subtree: true });
    for (const animation of all) {
      animation.pause();
      animation.currentTime = ms;
    }
    return {
      lasts: Math.max(...all.map((one) => Number(one.effect?.getComputedTiming().endTime))),
      opacity: Number(getComputedStyle(layer).opacity),
      beads: [...layer.querySelectorAll("[data-click-burst-bead]")].map((bead) => {
        const { x, y, width, height } = bead.getBoundingClientRect();
        return {
          x: x + width / 2,
          y: y + height / 2,
          size: Math.min(width, height),
          image: getComputedStyle(bead).backgroundImage,
        };
      }),
    };
  }, ms);

test("lights the beads over the button, sends them outwards, and fades them out", {
  tag: "@engines",
}, async ({ page }) => {
  await openStill(page, "Save");
  const box = await page.getByRole("button").boundingBox();
  if (!box) throw new Error("The button has no box");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.click(x, y);
  await expect(layers(page)).toHaveCount(1);
  const start = await at(page, 0);
  const end = await at(page, 700);
  const lit = await at(page, 100);

  expect([lit.lasts, start.opacity, lit.opacity, end.opacity]).toEqual([700, 0, 1, 0]);
  expect(lit.beads).toHaveLength(18);
  for (const bead of lit.beads) {
    expect(bead.size).toBeGreaterThan(3);
    expect(bead.image).toContain("radial-gradient");
  }
  const far = (bead?: { x: number; y: number }) =>
    bead ? Math.hypot(bead.x - x, bead.y - y) : Number.NaN;
  end.beads.forEach((bead, i) => {
    expect(far(bead)).toBeGreaterThan(far(start.beads[i]) + 1);
    // The default `distance`, and half a pixel for rounding.
    expect(far(bead)).toBeLessThan(56.5);
  });

  // The same moment with the burst and without it: only the light differs, on the button too.
  // Without the button's round ends, beside which a light behind it would show.
  const clip = { x: x - 40, y: y - 16, width: 80, height: 32 };
  const shown = await picture(page, clip);
  await layers(page).evaluate((layer) => {
    layer.style.display = "none";
  });
  const plain = await picture(page, clip);
  let changed = 0;
  for (let py = 0; py < shown.height; py++) {
    for (let px = 0; px < shown.width; px++) {
      const before = plain.at(px, py);
      if (shown.at(px, py).some((value, i) => Math.abs(value - (before[i] ?? 0)) > 40)) changed++;
    }
  }
  expect(changed, "pixels of the button that the light covers").toBeGreaterThan(20);
});

for (const [scene, what] of [
  ["NativeDialog", "a modal dialog"],
  ["Fixed", "a fixed box"],
  ["Absolute", "a box placed from further out"],
  ["Inline", "an inline element that can't clip"],
  ["Contents", "an element without a box that can't clip"],
] as const) {
  test(`shows a whole burst in ${what}`, { tag: "@engines" }, async ({ page }) => {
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
  test(`gives a ${name} no scrollbar when the button is in its corner`, {
    tag: "@engines",
  }, async ({ page }) => {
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

test("lets 40 fast clicks through, shows six bursts at most, and leaves nothing", {
  tag: "@engines",
}, async ({ page }) => {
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

test("starts where the pointer is, or in the middle of the button for a key", {
  tag: "@engines",
}, async ({ page }) => {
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

test("answers a click on a label once", { tag: "@engines" }, async ({ page }) => {
  await openStill(page, "Label");
  await page.getByText("Send me news").click();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await expect(layers(page)).toHaveCount(1);
});

test("answers a like but not an unlike", { tag: "@engines" }, async ({ page }) => {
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

test("adds nothing under reduced motion, and shows nothing in forced colours", {
  tag: "@engines",
}, async ({ page, browserName }) => {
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
