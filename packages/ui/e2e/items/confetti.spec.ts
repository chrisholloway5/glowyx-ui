import { expect, type Page, test } from "@playwright/test";
import { itemPage, type OpenOptions, testEffectPage } from "./page.js";

const { open } = itemPage("confetti");
testEffectPage("confetti", open, { scene: "Order" });
const everywhere = { tag: "@engines" };

const canvas = (page: Page) => page.locator("canvas[data-glowyx-confetti]");
const order = (page: Page) => page.getByRole("button", { name: "Order" }).click();
/** Opens a scene and stops the page's clock, so that a frame comes only when a test asks for it. */
async function openStill(page: Page, scene: string, options?: OpenOptions) {
  await page.clock.install();
  await open(page, scene, options);
  await page.clock.pauseAt(Date.now() + 60_000);
}
/** Which parts of the window have colour: the share of its height and width where the pieces lie. */
const found = (page: Page) =>
  canvas(page).evaluate((el) => {
    const { width, height } = el as HTMLCanvasElement;
    // Read from a copy: a browser warns of a canvas that is read more than once.
    const copy = Object.assign(document.createElement("canvas"), { width, height });
    const context = copy.getContext("2d") as CanvasRenderingContext2D;
    context.drawImage(el as HTMLCanvasElement, 0, 0);
    const { data } = context.getImageData(0, 0, width, height);
    let [left, top, right, bottom, count] = [1, 1, 0, 0, 0];
    let isRed = true;
    for (let i = 0; i < data.length; i += 4) {
      if ((data[i + 3] ?? 0) < 200) continue;
      const [x, y] = [((i / 4) % width) / width, Math.floor(i / 4 / width) / height];
      [left, top, right, bottom] = [
        Math.min(left, x),
        Math.min(top, y),
        Math.max(right, x),
        Math.max(bottom, y),
      ];
      isRed &&= (data[i] ?? 0) > 200 && Math.abs((data[i + 1] ?? 0) - (data[i + 2] ?? 0)) < 40;
      count++;
    }
    return { left, top, right, bottom, count, isRed };
  });
/** How many pixels of a picture of the window are red, as people see them. */
async function redSeen(page: Page) {
  const picture = (await page.screenshot({ animations: "allow" })).toString("base64");
  return page.evaluate(async (picture) => {
    const image = new Image();
    image.src = `data:image/png;base64,${picture}`;
    await image.decode();
    const el = Object.assign(document.createElement("canvas"), {
      width: image.width,
      height: image.height,
    });
    const context = el.getContext("2d") as CanvasRenderingContext2D;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, el.width, el.height);
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      if ((data[i] ?? 0) > 230 && (data[i + 1] ?? 255) < 60 && (data[i + 2] ?? 255) < 60) count++;
    }
    return count;
  }, picture);
}

test(
  "fires for a new order, on one canvas that goes with the last piece",
  everywhere,
  async ({ page }) => {
    await openStill(page, "Order");
    await page.clock.runFor(200);
    await expect(canvas(page)).toHaveCount(0);
    await order(page);
    await order(page);
    await page.clock.runFor(500);
    await expect(canvas(page)).toHaveCount(1);
    await expect(canvas(page)).toHaveAttribute("aria-hidden", "true");
    await expect(page.locator("output")).toHaveText("0 over");
    await page.clock.runFor(3600);
    await expect(canvas(page)).toHaveCount(0);
    await expect(page.locator("output")).toHaveText("2 over");
  },
);

test("draws the colour that it is given, and its lighter back", everywhere, async ({ page }) => {
  await openStill(page, "Red");
  await order(page);
  await page.clock.runFor(700);
  const { count, isRed } = await found(page);
  expect(count).toBeGreaterThan(2000);
  expect(isRed).toBe(true);
  expect(await redSeen(page)).toBeGreaterThan(1000);
});

test("lets presses and the keyboard through to the page", everywhere, async ({ page }) => {
  await openStill(page, "Red");
  await order(page);
  await page.clock.runFor(300);
  await expect(canvas(page)).toHaveCount(1);
  await page.getByRole("button", { name: "Pressed 0" }).click();
  // Safari gives a button no focus when it is clicked.
  await page.getByRole("button", { name: "Pressed 1" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Pressed 2" })).toBeVisible();
});

/** Fires in a scene, and finds the pieces at each of these moments of the shower. */
async function shower(page: Page, scene: string, moments: number[]) {
  await openStill(page, scene);
  await order(page);
  const all: Awaited<ReturnType<typeof found>>[] = [];
  let now = 0;
  for (const moment of moments) {
    await page.clock.runFor(moment - now);
    now = moment;
    all.push(await found(page));
  }
  return all;
}

test("a burst comes from the middle", async ({ page }) => {
  const [start, later] = await shower(page, "Red", [50, 700]);
  expect(start?.left).toBeGreaterThan(0.35);
  expect(start?.right).toBeLessThan(0.65);
  expect(start?.bottom).toBeLessThan(0.56);
  expect(later?.top).toBeLessThan(0.2);
});

test("the sides come from both lower corners, and get up high", async ({ page }) => {
  const [start, later] = await shower(page, "Sides", [60, 1000]);
  expect(start?.left).toBeLessThan(0.05);
  expect(start?.right).toBeGreaterThan(0.95);
  expect(start?.top).toBeGreaterThan(0.6);
  expect(later?.top).toBeLessThan(0.35);
});

test("rain falls from the top to the bottom, over the whole width", async ({ page }) => {
  const [start, later] = await shower(page, "Rain", [500, 3000]);
  expect(start?.left).toBeLessThan(0.1);
  expect(start?.right).toBeGreaterThan(0.9);
  expect(start?.bottom).toBeLessThan(0.35);
  expect(later?.bottom).toBeGreaterThan(0.9);
});

test("fireworks open in the air, one after the other", async ({ page }) => {
  const [start, later] = await shower(page, "Fireworks", [40, 1200]);
  expect(start?.left).toBeGreaterThan(0.2);
  expect(start?.right).toBeLessThan(0.4);
  expect(start?.bottom).toBeLessThan(0.5);
  expect(later?.right).toBeGreaterThan(0.6);
});

test("ends in peace when the button and the page's part are gone", everywhere, async ({ page }) => {
  await openStill(page, "Leaves");
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(page.getByRole("heading")).toHaveText("Thank you");
  await page.clock.runFor(100);
  // From the corner where the button was.
  const { left, top, count } = await found(page);
  expect(count).toBeGreaterThan(200);
  expect(left).toBeGreaterThan(0.8);
  expect(top).toBeGreaterThan(0.6);
  await page.clock.runFor(4000);
  await expect(canvas(page)).toHaveCount(0);
});

for (const [whose, scene] of [
  ["the browser's own dialog", "OverDialog"],
  ["our Dialog", "OverOurDialog"],
] as const) {
  test(`flies above ${whose}, which the same press opens`, everywhere, async ({ page }) => {
    await openStill(page, scene);
    await order(page);
    await page.clock.runFor(900);
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(await redSeen(page)).toBeGreaterThan(1000);
    // It is nothing but a picture: Escape reaches the dialog.
    await page.keyboard.press("Escape");
    await page.clock.runFor(500);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
}

test(
  "a window that changes its size keeps the pieces in it, and gets no scrollbar",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 600 });
    await openStill(page, "Rain", { host: "reset" });
    await order(page);
    await page.clock.runFor(2000);
    await page.setViewportSize({ width: 400, height: 800 });
    await page.clock.runFor(100);
    const { left, right } = await found(page);
    expect([left < 0.1, right > 0.9]).toEqual([true, true]);
    const size = await page.evaluate(() => {
      const { scrollWidth, scrollHeight } = document.documentElement;
      return [scrollWidth, scrollHeight, innerWidth, innerHeight];
    });
    expect(size.slice(0, 2)).toEqual(size.slice(2));
    await expect(canvas(page)).toHaveJSProperty("offsetWidth", 400);
  },
);

test("never flies with reduced motion, and says that it is over", everywhere, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Order");
  await order(page);
  await expect(page.locator("output")).toHaveText("1 over");
  await expect(canvas(page)).toHaveCount(0);
});

test("isn't on paper", async ({ page }) => {
  await openStill(page, "Red");
  await order(page);
  await page.clock.runFor(300);
  await expect(canvas(page)).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(canvas(page)).toBeHidden();
});
