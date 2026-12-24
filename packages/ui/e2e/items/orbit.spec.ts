import { expect, type Locator, type Page, test } from "@playwright/test";
import { contrastNextToText, itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("orbit");
testEffectPage("orbit", open, { scene: "Round", continuous: true });
const tag = "@engines";

/** Each item: its angle from the top round the middle, how far it is tilted, and whether it sticks out. */
const items = (root: Locator, seconds?: number) =>
  root.evaluate(async (el, seconds) => {
    if (seconds !== undefined) {
      for (const one of el.getAnimations({ subtree: true })) {
        one.pause();
        one.currentTime = seconds * 1000;
      }
    }
    await new Promise(requestAnimationFrame);
    const box = el.getBoundingClientRect();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    return [...el.querySelectorAll("[data-orbit-item]")].map((item) => {
      const own = item.getBoundingClientRect();
      const [dx, dy] = [own.x + own.width / 2 - x, own.y + own.height / 2 - y];
      // A box that is tilted is larger than the item is by itself.
      const near = Number(getComputedStyle(item).scale) || 1;
      return {
        angle: (Math.atan2(dx, -dy) * (180 / Math.PI) + 360) % 360,
        far: Math.hypot(dx, dy),
        tilt: own.width - (item as HTMLElement).offsetWidth * near,
        out: Math.max(box.x - own.x, own.right - box.right, box.y - own.y, own.bottom - box.bottom),
        layer: Number(getComputedStyle(item.parentElement as Element).zIndex) || 0,
      };
    });
  }, seconds);
const running = (root: Locator) =>
  root.evaluate(
    (el) => el.getAnimations({ subtree: true }).filter((one) => one.playState === "running").length,
  );
const press = (page: Page, name: string) => page.getByRole("button", { name }).click();

test("carries upright items round the middle, inside its box, from where the server drew them", {
  tag,
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const scene of ["Round", "Wide", "Deep"]) {
    const sent = await items(await open(page, scene, { hydrate: "never" }));
    expect(sent.map(({ angle }) => Math.round(angle) % 360)).toEqual([0, 90, 180, 270]);
    const root = await open(page, scene);
    for (const seconds of [0, 4, 11, 26.5]) {
      const way = scene === "Deep" ? -1 : 1;
      for (const [i, { angle, tilt, out, far }] of (await items(root, seconds)).entries()) {
        const wanted = (i * 90 + way * seconds * 12 + 720) % 360;
        expect(Math.abs(((angle - wanted + 540) % 360) - 180), scene).toBeLessThan(0.5);
        expect(Math.abs(tilt)).toBeLessThan(0.5);
        expect(out).toBeLessThan(0.5);
        expect(far).toBeCloseTo(sent[0]?.far ?? 0, 0);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    }
  }
});

test("passes in front of the middle below and behind it above", { tag }, async ({ page }) => {
  const root = await open(page, "Deep");
  for (const seconds of [2, 9, 16]) {
    for (const { angle, layer } of await items(root, seconds)) {
      expect(layer, `at ${Math.round(angle)} degrees`).toBe(angle > 90 && angle < 270 ? 1 : -1);
    }
  }
});

test("swings a fan inside its arc", { tag }, async ({ page }) => {
  const root = await open(page, "Fan");
  for (const seconds of [0, 1, 3, 5, 8]) {
    for (const { angle, tilt } of await items(root, seconds)) {
      expect((angle + 90.5) % 360).toBeLessThan(181);
      expect(Math.abs(tilt)).toBeLessThan(0.5);
    }
  }
});

test("rests under the pointer and goes on from there", { tag }, async ({ page }) => {
  const root = await open(page, "Round");
  await expect.poll(() => running(root)).toBe(8);
  await page.waitForTimeout(500);
  await root.hover();
  await expect.poll(() => running(root)).toBe(0);
  const [rest] = await items(root);
  await page.waitForTimeout(300);
  const [later] = await items(root);
  expect(later?.angle).toBeCloseTo(rest?.angle ?? 0, 1);
  await page.mouse.move(0, 0);
  await expect.poll(() => running(root)).toBe(8);
  const [on] = await items(root);
  expect((on?.angle ?? 0) - (rest?.angle ?? 0)).toBeGreaterThanOrEqual(-0.05);
  expect((on?.angle ?? 0) - (rest?.angle ?? 0)).toBeLessThan(5);
  // The keyboard holds it too.
  await page.getByRole("button", { name: "Faster" }).focus();
  await page.keyboard.press("Tab");
  await expect.poll(() => running(root)).toBe(0);
});

test("spreads anew when an item comes, and keeps them all in step", { tag }, async ({ page }) => {
  const root = await open(page, "Round");
  await page.waitForTimeout(600);
  await press(page, "More");
  await page.waitForTimeout(800);
  const found = await items(root);
  const first = found[0]?.angle ?? 0;
  expect(first).toBeGreaterThan(3);
  for (const [i, { angle, tilt }] of found.entries()) {
    expect((angle - first + 360.5) % 360).toBeCloseTo(i * 72 + 0.5, 0);
    expect(Math.abs(tilt)).toBeLessThan(0.5);
  }
});

test("leaves muted words readable on the glow in the middle", { tag }, async ({ page }) => {
  for (const dark of [false, true]) {
    await open(page, "Round", { dark });
    const [worst] = await contrastNextToText(page, page.locator("p"), [0]);
    expect(worst).toBeGreaterThan(4.5);
  }
});

/** How far the first item goes, in pixels, in the moment in which a button is pressed. */
const jump = (page: Page, name: string) =>
  page.getByRole("button", { name }).evaluate(async (button) => {
    const at = () => {
      const { x, y, width, height } = (
        document.querySelector("[data-orbit-item]") as Element
      ).getBoundingClientRect();
      return [x + width / 2, y + height / 2] as const;
    };
    // Of a new frame, or what the orbit went since the last one would count too.
    await new Promise(requestAnimationFrame);
    const [x, y] = at();
    (button as HTMLElement).click();
    await Promise.resolve();
    const [nextX, nextY] = at();
    return Math.hypot(nextX - x, nextY - y);
  });

test("takes another speed, and turns round, without a jump", { tag }, async ({ page }) => {
  for (const scene of ["Round", "Fan"]) {
    const root = await open(page, scene);
    await page.waitForTimeout(1500);
    for (const name of ["Faster", "Turn round", "Slower", "Turn round"]) {
      // WebKit on Linux was off by up to 1.5 px here.
      expect(await jump(page, name), `${scene}: ${name}`).toBeLessThan(2);
    }
    await expect.poll(() => running(root)).toBe(8);
  }
});

test("passes on the right side of the middle when depth comes later", { tag }, async ({ page }) => {
  const root = await open(page, "Round");
  await page.waitForTimeout(300);
  // As if it had run for eleven seconds.
  await root.evaluate((el) => {
    for (const one of el.getAnimations({ subtree: true })) one.currentTime = 11_000;
  });
  await press(page, "Deep");
  await page.waitForTimeout(100);
  const found = await items(root);
  expect(found[0]?.angle).toBeGreaterThan(130);
  for (const { angle, layer } of found) {
    expect(layer, `at ${Math.round(angle)} degrees`).toBe(angle > 90 && angle < 270 ? 1 : -1);
  }
});
