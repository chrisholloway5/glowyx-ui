import { expect, type Locator, test } from "@playwright/test";
import { itemPage, picture, testEffectPage } from "./page.js";

const { open } = itemPage("hover-swap");
testEffectPage("hover-swap", open, { scene: "Same" });

/** How far down a piece has rolled, in px. */
const rolled = (piece: Locator) =>
  piece.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42);
const width = async (box: Locator) => (await box.boundingBox())?.width ?? 0;

test("rolls from the edge of the button on, by one line and its room", async ({ page }) => {
  await open(page, "Same");
  const button = page.getByRole("button").first();
  const piece = button.locator("[data-hover-swap-piece]");
  const box = await button.boundingBox();
  if (!box) throw new Error("No box");
  await page.mouse.move(box.x + 4, box.y + box.height / 2);
  const height = await piece.evaluate((el) => (el as HTMLElement).offsetHeight);
  const room = await piece.evaluate(
    (el) => 0.45 * Number.parseFloat(getComputedStyle(el).fontSize),
  );
  await expect.poll(() => rolled(piece)).toBeCloseTo(-height - room, 0);
  await page.mouse.move(0, 0);
  await expect.poll(() => rolled(piece)).toBe(0);
});

test("turns round where it is when the pointer leaves early", async ({ page }) => {
  await open(page, "Same");
  const button = page.getByRole("button").first();
  const piece = button.locator("[data-hover-swap-piece]");
  // Followed frame by frame: a jump to either end would show.
  await piece.evaluate((el) => {
    const seen: number[] = [];
    Object.assign(window, { seen });
    const look = () => {
      seen.push(new DOMMatrix(getComputedStyle(el).transform).m42);
      requestAnimationFrame(look);
    };
    look();
  });
  await button.hover();
  await expect.poll(() => rolled(piece)).toBeLessThan(-4);
  await page.mouse.move(0, 0);
  await expect.poll(() => rolled(piece)).toBe(0);
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
  const low = seen.indexOf(Math.min(...seen));
  const back = seen.slice(low);
  expect(back).toEqual([...back].sort((a, b) => a - b));
  expect(back.some((y) => y < -1 && y > (seen[low] ?? 0))).toBe(true);
});

test("the keyboard's focus rolls it, and a disabled button stays", async ({ page }) => {
  await open(page, "Same");
  await page.keyboard.press("Tab");
  await expect
    .poll(() => rolled(page.getByRole("button").first().locator("[data-hover-swap-piece]")))
    .toBeLessThan(-15);
  const off = page.getByRole("button", { name: "Out of use" });
  await off.hover({ force: true });
  await page.waitForTimeout(150);
  expect(await rolled(off.locator("[data-hover-swap-piece]"))).toBe(0);
});

test("is as wide as its words, or as the longer ones, and stays so", async ({ page }) => {
  await open(page, "Same");
  const [swap, plain] = [page.getByRole("button").first(), page.getByRole("button").nth(1)];
  expect(await width(swap)).toBeCloseTo(await width(plain), 0);
  expect((await swap.boundingBox())?.y).toBe((await plain.boundingBox())?.y);

  await open(page, "Other");
  for (const name of ["Go", "Read on"]) {
    const button = page.getByRole("button", { name });
    const before = await width(button);
    await button.hover();
    await page.waitForTimeout(400);
    expect(await width(button)).toBe(before);
  }
  await page.mouse.move(0, 0);
  // Centred in the room of the longer line.
  const go = page.getByRole("button", { name: "Go" });
  const off = await go.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el.querySelector("[data-hover-swap-piece]") as Element);
    const [words, box] = [range.getBoundingClientRect(), el.getBoundingClientRect()];
    return words.left + words.width / 2 - box.left - box.width / 2;
  });
  expect(Math.abs(off)).toBeLessThan(1);
});

test("letters on two lines each show their own twin", async ({ page }) => {
  await open(page, "Letters");
  const words = page.locator("[data-hover-swap-clip]");
  const tops = await words.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().top));
  expect(new Set(tops).size).toBeGreaterThan(1);
  await page.getByRole("link").hover();
  const last = page.locator("[data-hover-swap-piece]").last();
  await expect.poll(() => rolled(last)).toBeLessThan(-40);
  // Nothing outside a word's own line is drawn.
  expect(await words.first().evaluate((el) => getComputedStyle(el).maskImage !== "none")).toBe(
    true,
  );
});

test("the tails of the letters are whole in a tight line", async ({ page }) => {
  await open(page, "Tails");
  const ink: number[] = [];
  for (const line of await page.locator("p").all()) {
    const box = await line.boundingBox();
    if (!box) throw new Error("No box");
    // From above the feet of the letters to below the line.
    const { at, width, height } = await picture(page, {
      x: box.x,
      y: box.y + box.height - 12,
      width: 200,
      height: 32,
    });
    let sum = 0;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) sum += 255 - (at(x, y)[0] ?? 255);
    ink.push(sum);
  }
  const [plain = 0, whole = 0, letters = 0] = ink;
  expect(plain).toBeGreaterThan(0);
  expect(whole / plain).toBeGreaterThan(0.98);
  expect(letters / plain).toBeGreaterThan(0.98);
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true });
  test("a tap leaves the first words", async ({ page }) => {
    await open(page, "Same");
    await page.getByRole("button").first().tap();
    await page.waitForTimeout(200);
    expect(await rolled(page.locator("[data-hover-swap-piece]").first())).toBe(0);
  });
});

test("reduced motion keeps the first words", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Other");
  await page.getByRole("button", { name: "Go" }).hover();
  await page.waitForTimeout(100);
  expect(await rolled(page.locator("[data-hover-swap-piece]").first())).toBe(0);
});
