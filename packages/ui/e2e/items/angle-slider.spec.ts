import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("angle-slider");

const slider = (page: Page, name: string) => page.getByRole("slider", { name });
const area = (page: Page, name: string) =>
  page.locator("[data-slot=angle-slider-area]").filter({ has: slider(page, name) });

/** The place at an angle, as a part of the radius away from the middle. */
async function place(page: Page, name: string, angle: number, away = 0.85) {
  const box = await area(page, name).boundingBox();
  if (!box) throw new Error("not drawn");
  const turn = (angle * Math.PI) / 180;
  const radius = (box.width / 2) * away;
  return {
    x: box.x + box.width / 2 + radius * Math.sin(turn),
    y: box.y + box.height / 2 - radius * Math.cos(turn),
  };
}

/** The nearest whole pixel, since some browsers tell a page no parts of one, and the angle it is at. */
async function pixelAt(page: Page, name: string, angle: number) {
  const { x, y } = await place(page, name, angle);
  const box = await area(page, name).boundingBox();
  if (!box) throw new Error("not drawn");
  const at = { x: Math.round(x), y: Math.round(y) };
  const turn = Math.atan2(at.x - box.x - box.width / 2, box.y + box.height / 2 - at.y);
  return { ...at, angle: Math.round((turn * 180) / Math.PI) };
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`the thumb stays under the mouse, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    await open(page, "Dials", { dir });
    const direction = slider(page, "Direction");
    const from = await pixelAt(page, "Direction", 60);
    const to = await pixelAt(page, "Direction", 100);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 4 });
    await expect(direction).toHaveAttribute("aria-valuenow", String(to.angle));
    const thumb = await direction.boundingBox();
    const on = await place(page, "Direction", to.angle, 0.72);
    expect((thumb?.x ?? 0) + (thumb?.width ?? 0) / 2).toBeCloseTo(on.x, 0);
    expect((thumb?.y ?? 0) + (thumb?.height ?? 0) / 2).toBeCloseTo(on.y, 0);
    await page.mouse.up();
    // The keys go on from there.
    await page.keyboard.press("ArrowRight");
    await expect(direction).toHaveAttribute("aria-valuenow", String(to.angle + 1));
  });
}

test("a knob stays at its end while the mouse goes on through the gap", async ({ page }) => {
  await open(page, "Dials");
  const start = await place(page, "Loudness", 0);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (const angle of [60, 120, 170, 200, 240]) {
    const { x, y } = await place(page, "Loudness", angle);
    await page.mouse.move(x, y);
  }
  await expect(slider(page, "Loudness")).toHaveAttribute("aria-valuenow", "100");
  await page.mouse.up();
});

test("the whole dot of a knob can be taken, its inner edge too", async ({ page }) => {
  await open(page, "Dials");
  // The dot is at the top, 27% of the width from the middle and 6px to its edge.
  const edge = await place(page, "Loudness", 0, 0.54 - 5 / 80);
  await page.mouse.move(edge.x, edge.y);
  await page.mouse.down();
  const to = await place(page, "Loudness", 90, 0.54);
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
  await expect(slider(page, "Loudness")).toHaveAttribute("aria-valuenow", "83");
  // It doesn't lie on the number beside it, which can still be pressed.
  const input = page.getByRole("textbox", { name: "Loudness" });
  const [box, dot] = [
    await input.boundingBox(),
    await area(page, "Loudness").locator("[data-slot=angle-slider-grip]").boundingBox(),
  ];
  if (!box || !dot) throw new Error("not drawn");
  expect(dot.x).toBeGreaterThanOrEqual(box.x + box.width);
  await input.click();
  await expect(input).toBeFocused();
  await expect(slider(page, "Loudness")).toHaveAttribute("aria-valuenow", "83");
});

test("the number in the middle can be pressed and typed in", async ({ page }) => {
  await open(page, "Dials");
  const input = page.getByRole("textbox", { name: "Loudness" });
  await input.click();
  await input.fill("80");
  await page.keyboard.press("Enter");
  await expect(slider(page, "Loudness")).toHaveAttribute("aria-valuenow", "80");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  /** Playwright has a tap only; this is what the browser itself gets from the glass. */
  async function swipe(page: Page, from: { x: number; y: number }, by: number) {
    const glass = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
      glass.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: y === undefined ? [] : [{ x: from.x, y }],
      });
    await touch("touchStart", from.y);
    for (let step = 1; step <= 8; step++) await touch("touchMove", from.y + (by * step) / 8);
    await touch("touchEnd");
  }
  const scrolled = (page: Page) => page.evaluate(() => window.scrollY);

  test("the ring turns, and the middle leaves the page to the finger", async ({ page }) => {
    await open(page, "Dials");
    await swipe(page, await place(page, "Direction", 90), -60);
    await expect(slider(page, "Direction")).not.toHaveAttribute("aria-valuenow", "0");
    expect(await scrolled(page)).toBe(0);

    const before = (await slider(page, "Direction").getAttribute("aria-valuenow")) ?? "";
    await swipe(page, await place(page, "Direction", 0, 0), -60);
    await expect.poll(() => scrolled(page)).toBeGreaterThan(20);
    await expect(slider(page, "Direction")).toHaveAttribute("aria-valuenow", before);
  });
});
