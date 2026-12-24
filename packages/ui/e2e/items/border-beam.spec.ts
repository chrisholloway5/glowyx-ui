import { expect, type Locator, test } from "@playwright/test";
import {
  animations,
  expectGoesOnFromPause,
  itemPage,
  states,
  testEffectPage,
  worstContrast,
} from "./page.js";

const { open } = itemPage("border-beam");
testEffectPage("border-beam", open, { scene: "Plan", continuous: true });

/** The middle of each light, in pixels of the viewport, and its size. */
const middles = (root: Locator) =>
  root.locator("[data-border-beam-light]").evaluateAll((lights) =>
    lights.map((light) => {
      const { x, y, width, height } = light.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2, size: Math.round(width) };
    }),
  );

/** Steps the head of the light through equal parts of a lap: how far each took it, and whether the shape's edge is there. */
const lap = (host: Locator) =>
  host.evaluate((el) => {
    const light = el.querySelector("[data-border-beam-ring] [data-border-beam-light]");
    const animation = light?.getAnimations()[0];
    if (!light || !animation) throw new Error("No light moves");
    animation.pause();
    const duration = Number(animation.effect?.getComputedTiming().duration);
    // Firefox rounds a box to a sixtieth of a pixel, so a step is never much shorter than 2 px.
    const size = el.getBoundingClientRect();
    const parts = Math.min(400, size.width + size.height);
    const at = Array.from({ length: parts + 1 }, (_, i) => {
      animation.currentTime = (i / parts) * duration;
      const { x, y, width, height } = light.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    });
    // Where the host clips, the light runs inside its border, and there the shape is another.
    const shape = el.querySelector("[data-testid=inside]") ?? el;
    const inside = (x: number, y: number) => shape.contains(document.elementFromPoint(x, y));
    const steps: number[] = [];
    const off: string[] = [];
    for (let i = 1; i < parts; i++) {
      const [a, b, c] = [at[i - 1], at[i], at[i + 1]];
      if (!a || !b || !c) continue;
      const [dx, dy, ex, ey] = [b.x - a.x, b.y - a.y, c.x - b.x, c.y - b.y];
      const far = Math.hypot(dx, dy);
      // Not at a square corner, which a straight step cuts short.
      if (dx * ex + dy * ey < 0.7 * far * Math.hypot(ex, ey)) {
        i++;
        continue;
      }
      steps.push(far);
      // Clockwise, so outside is to the left: 5 px that way there is nothing of the shape, 5 px the other way there is.
      const [ox, oy] = [(dy / far) * 5, (-dx / far) * 5];
      if (inside(b.x + ox, b.y + oy) || !inside(b.x - ox, b.y - oy)) off.push(`${b.x}, ${b.y}`);
    }
    return { pace: Math.max(...steps) / Math.min(...steps), off, measured: steps.length / parts };
  });

for (const shape of ["card", "tall", "circle", "pill", "corners", "strip", "clipped", "framed"]) {
  test(`goes round at one pace, on the very edge: ${shape}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, "Shapes");
    const host = page.getByTestId(shape);
    await host.scrollIntoViewIfNeeded();
    const { pace, off, measured } = await lap(host);
    expect(measured).toBeGreaterThan(0.95);
    expect(off).toEqual([]);
    expect(pace).toBeLessThan(1.05);
  });
}

test("starts where the server drew it", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Shapes", { hydrate: "never" });
  const drawn = await middles(page.getByTestId("tall"));
  await open(page, "Shapes");
  const tall = page.getByTestId("tall");
  await expect.poll(async () => (await animations(tall)).length).toBe(13);
  const built = await middles(tall);
  expect(drawn.map(({ size }) => size)).toEqual(built.map(({ size }) => size));
  drawn.forEach(({ x, y }, i) => {
    expect(Math.hypot(x - (built[i]?.x ?? 0), y - (built[i]?.y ?? 0))).toBeLessThan(10);
  });
});

test("paused holds the light where it is, and it goes on from there", { tag: "@engines" }, async ({
  page,
}) => {
  await expectGoesOnFromPause(page, await open(page, "Plan"));
});

test("lies on its parent's border, takes no room and lets clicks through", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Plan");
  await expect.poll(async () => (await animations(root)).length).toBe(13);
  const host = root.locator("..");
  expect(await root.boundingBox()).toEqual(await host.boundingBox());
  const height = await host.evaluate((el) => el.getBoundingClientRect().height);
  await root.evaluate((el) => {
    (el as HTMLElement).style.display = "none";
  });
  expect(await host.evaluate((el) => el.getBoundingClientRect().height)).toBe(height);
  await root.evaluate((el) => {
    (el as HTMLElement).style.display = "";
  });
  await page.getByRole("button", { name: "Choose" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-chosen", "");
});

test("reaches the edge over borders of four widths", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Shapes");
  const uneven = page.getByTestId("uneven");
  const root = uneven.locator("[data-glowyx-border-beam]");
  await expect.poll(async () => (await animations(root)).length).toBe(13);
  expect(await root.boundingBox()).toEqual(await uneven.boundingBox());
});

test("is as round as the inner side of a thick border that clips", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Shapes");
  const ring = page.getByTestId("framed").locator("[data-border-beam-ring]");
  await expect(ring).toHaveCSS("border-top-left-radius", "22px 34px");
  await expect(ring).toHaveCSS("border-bottom-right-radius", "16px 28px");
});

test("comes on in a panel that was closed when the page loaded", { tag: "@engines" }, async ({
  page,
}) => {
  // Chromium and Firefox tell only the window about a ResizeObserver loop.
  await page.addInitScript(() =>
    window.addEventListener("error", ({ message }) => console.error(message)),
  );
  const root = await open(page, "Closed");
  await page.getByRole("button", { name: "Details" }).click();
  await expect
    .poll(async () => (await states(root)).filter((state) => state === "running").length)
    .toBe(13);
  await page.waitForTimeout(200);
});

for (const dark of [false, true]) {
  test(`muted text stays readable under it in ${dark ? "dark" : "light"} mode`, {
    tag: "@engines",
  }, async ({ page }) => {
    await expect(await open(page, "Lit", { dark })).toBeVisible();
    // A lap of this card takes 7.5 s.
    const moments = Array.from({ length: 16 }, (_, i) => i / 2);
    const words = page.getByTestId("words");
    expect(
      await worstContrast(page, words, "var(--muted-foreground)", moments),
    ).toBeGreaterThanOrEqual(4.5);
  });

  test(`the longest light on a small tile leaves muted text readable in ${dark ? "dark" : "light"} mode`, {
    tag: "@engines",
  }, async ({ page }) => {
    await expect(await open(page, "Tile", { dark })).toBeVisible();
    // A lap of this tile takes 3.5 s.
    const moments = Array.from({ length: 18 }, (_, i) => i / 5);
    const words = page.getByTestId("words");
    expect(
      await worstContrast(page, words, "var(--muted-foreground)", moments),
    ).toBeGreaterThanOrEqual(4.5);
  });
}

test("is gone in forced colours and on paper", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  const root = await open(page, "Plan");
  await expect(root).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(root).toBeHidden();
  if (browserName === "webkit") return; // It has no forced colours.
  await page.emulateMedia({ media: "screen", forcedColors: "active" });
  await expect(root).toBeHidden();
});
