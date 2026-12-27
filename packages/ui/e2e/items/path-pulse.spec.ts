import { expect, type Page, test } from "@playwright/test";
import { computedColor, fixture } from "../support.js";
import { needs } from "./engines.js";

const open = fixture("../items/path-pulse.fixture", "body{margin:0;background:#fff}");
test.use({ viewport: { width: 1300, height: 1200 } });

interface Ink {
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** The middle of all that is more blue than red, and the other way round, along each side. */
  blue: { x: number; y: number };
  red: { x: number; y: number };
}

/** Where a box isn't white, or null when nothing is drawn. */
async function ink(page: Page, id: string): Promise<Ink | null> {
  const png = await page.getByTestId(id).screenshot({ scale: "css" });
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No canvas");
    context.drawImage(image, 0, 0);
    const { data, width } = context.getImageData(0, 0, image.width, image.height);
    const all: [number, number][] = [];
    const blue: [number, number][] = [];
    const red: [number, number][] = [];
    for (let i = 0; i < data.length; i += 4) {
      const [r = 0, g = 0, b = 0] = data.subarray(i, i + 3);
      if (Math.min(r, g, b) > 200) continue;
      const at: [number, number] = [(i / 4) % width, Math.floor(i / 4 / width)];
      all.push(at);
      if (b > r + 40) blue.push(at);
      if (r > b + 40) red.push(at);
    }
    if (!all.length) return null;
    const middle = (list: [number, number][]) => ({
      x: list.reduce((sum, [x]) => sum + x, 0) / list.length,
      y: list.reduce((sum, [, y]) => sum + y, 0) / list.length,
    });
    const xs = all.map(([x]) => x);
    const ys = all.map(([, y]) => y);
    return {
      left: Math.min(...xs),
      right: Math.max(...xs),
      top: Math.min(...ys),
      bottom: Math.max(...ys),
      blue: middle(blue),
      red: middle(red),
    };
  }, png.toString("base64"));
}

/** Holds every light at a share of its way. */
const hold = (page: Page, share: number) =>
  page.evaluate((share) => {
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = share * 2000;
    }
  }, share);

test("draws a line as thin as asked in a stretched box, and nothing without a path", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const line = await ink(page, "rest");
  // 100 px of a drawing 20 high: a stroke that stretched would be 10 px.
  expect(line).toMatchObject({ left: 0, right: 599, top: 49, bottom: 50 });
  expect(await ink(page, "none")).toBeNull();
});

test("shows nothing before the lines are known, as on the server", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await hold(page, 0.5);
  expect(await ink(page, "unmeasured")).toBeNull();
});

test("a light runs along its line, front first, and is outside at both ends", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await hold(page, 0.5);
  for (const [id, along, forward] of [
    ["end", "x", true],
    ["start", "x", false],
    ["down", "y", true],
    ["up", "y", false],
  ] as const) {
    const seen = await ink(page, id);
    if (!seen) throw new Error(`${id} shows no light`);
    const [from, to] = along === "x" ? [seen.left, seen.right] : [seen.top, seen.bottom];
    expect(to - from, id).toBeGreaterThan(50);
    expect(to - from, id).toBeLessThan(125);
    expect(from, id).toBeGreaterThan(150);
    expect(to, id).toBeLessThan(450);
    expect(seen.blue[along] > seen.red[along], id).toBe(forward);
  }
  for (const end of [0, 0.9999]) {
    await hold(page, end);
    for (const id of ["end", "start", "down", "up"]) expect(await ink(page, id), id).toBeNull();
  }
});

test("runs without layout or styles worked out anew", async ({ page, browserName }) => {
  needs("counts of layouts", browserName);
  await open(page);
  const session = await page.context().newCDPSession(page);
  await session.send("Performance.enable");
  const counts = async () => {
    const { metrics } = await session.send("Performance.getMetrics");
    const count = (name: string) => metrics.find((one) => one.name === name)?.value ?? Number.NaN;
    return { layouts: count("LayoutCount"), styles: count("RecalcStyleCount") };
  };
  await page.waitForTimeout(300);
  const before = await counts();
  await page.waitForTimeout(700);
  const after = await counts();
  expect(after.layouts - before.layouts).toBe(0);
  // One or two may be Playwright's own. A light moved by script would be 40.
  expect(after.styles - before.styles).toBeLessThan(5);
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });

  test("the drawing at rest stays, in the colour of text", async ({ page }) => {
    await open(page);
    const rest = page.getByTestId("rest").locator("[data-pulse-rest]");
    await expect(rest).toHaveCSS("background-color", await computedColor(page, "CanvasText"));
  });
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("no light shows, unless a place is given", async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(await ink(page, "end")).toBeNull();
    expect(await ink(page, "up")).toBeNull();
    await page.addStyleTag({ content: ":root{--glowyx-path-pulse-at:.5}" });
    expect((await ink(page, "end"))?.left).toBeGreaterThan(200);
    expect((await ink(page, "up"))?.top).toBeGreaterThan(200);
  });
});
