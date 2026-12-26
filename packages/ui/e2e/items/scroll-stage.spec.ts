import { expect, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("scroll-stage");
testEffectPage("scroll-stage", open, { scene: "Tilted" });
test.use({ viewport: { width: 800, height: 600 } });

/** How the thing is drawn, how large the page is, and what sticks out at its sides. */
const look = (page: Page) =>
  page.evaluate(() => {
    const frame = document.querySelector("[data-scroll-stage-frame]") as HTMLElement;
    const { transform, clipPath } = getComputedStyle(frame);
    const { left, width } = frame.getBoundingClientRect();
    const { scrollHeight, scrollWidth, clientWidth } = document.documentElement;
    const matrix = transform === "none" ? new DOMMatrix() : new DOMMatrix(transform);
    return {
      lean: Math.round((Math.asin(matrix.m23) * 180) / Math.PI),
      drop: Math.round(matrix.m42),
      clipPath,
      left,
      width,
      height: scrollHeight,
      over: scrollWidth - clientWidth,
      page: clientWidth,
    };
  });
const jump = async (page: Page, top: number) => {
  await page.evaluate((top) => scrollTo(0, top), top);
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
};

test("straightens until its middle is in the middle, and the page keeps its height", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Tilted");
  const { height } = await look(page);
  expect(height).toBe(2100);
  await jump(page, 300);
  await expect.poll(async () => (await look(page)).lean).toBe(24);
  // Its middle is at 1050.
  await jump(page, 525);
  await expect.poll(async () => (await look(page)).lean).toBe(12);
  expect(await look(page)).toMatchObject({ height, over: 0 });
  await jump(page, 750);
  await expect.poll(async () => (await look(page)).lean).toBe(0);
  await jump(page, 0);
  await expect.poll(async () => (await look(page)).lean).toBe(24);
});

test("one that rises at the end of the page makes it no longer, and gets there", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Low");
  expect(await look(page)).toMatchObject({ height: 1200, drop: 200 });
  await jump(page, 500);
  await expect.poll(async () => (await look(page)).drop).toBeLessThan(100);
  expect((await look(page)).height).toBe(1200);
  await jump(page, 600);
  await expect.poll(async () => (await look(page)).drop).toBe(0);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`grows to both edges of the window and never past them, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, "Bleed", { dir });
    const { width, left, over, page: room } = await look(page);
    expect({ width, over }).toEqual({ width: room, over: 0 });
    expect(left).toBeCloseTo(0, 0);
    // Without scroll timelines it begins a frame after the script, while it is still out of sight.
    await expect.poll(async () => (await look(page)).clipPath).toContain("34%");
    await jump(page, 750);
    await expect.poll(async () => (await look(page)).clipPath).not.toContain("34%");
    expect((await look(page)).clipPath).toMatch(/^inset\(0(px|%)?/);
    await page.setViewportSize({ width: 500, height: 600 });
    await expect.poll(async () => (await look(page)).width).toBe((await look(page)).page);
  });
}

test("a control on it can be pressed while it leans back", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Tilted");
  await jump(page, 450);
  await expect.poll(async () => (await look(page)).lean).toBeGreaterThan(10);
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.locator("output")).toHaveText("1");
});

test("a control that is still cut off is shown when the keyboard comes to it", async ({ page }) => {
  await open(page, "Bleed");
  await jump(page, 400);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Play" })).toBeFocused();
  await expect.poll(async () => (await look(page)).clipPath).toBe("none");
});

test("in view at load, the page looks the same before and after the script", {
  tag: "@engines",
}, async ({ page }) => {
  for (const scene of ["Seen", "Hero"]) {
    await open(page, scene, { hydrate: "never" });
    const before = await look(page);
    await open(page, scene);
    await expect(page.locator("[data-live]")).toHaveCount(1);
    expect((await look(page)).lean, scene).toBe(before.lean);
    // One is on its way already, and the other hasn't begun.
    if (scene === "Hero") expect(before.lean).toBe(24);
    else if (await page.evaluate(() => "ViewTimeline" in window)) {
      expect(before.lean).toBeLessThan(20);
      expect(before.lean).toBeGreaterThan(0);
    } else expect(before.lean).toBe(0);
  }
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("it stands in its place, before the script too", async ({ page }) => {
    for (const hydrate of ["never", "now"] as const) {
      await open(page, "Hero", { hydrate });
      expect((await look(page)).lean).toBe(0);
    }
  });
});
