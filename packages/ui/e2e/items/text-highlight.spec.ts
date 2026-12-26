import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  animations,
  contrastNextToText,
  expectNothingMoves,
  itemPage,
  linesOf,
  picture,
  pieces,
} from "./page.js";

const { open } = itemPage("text-highlight");

/** Holds the band at a share of its way. */
const hold = (root: Locator, share: number) =>
  root.evaluate(async (el, share) => {
    const [animation] = el.getAnimations();
    if (!animation) throw new Error("It isn't animated");
    animation.pause();
    animation.currentTime = Number(animation.effect?.getComputedTiming().endTime) * share;
    await animation.ready;
  }, share);

/** For each line, which part of it is red: how much, and where it begins and ends, from 0 to 1. */
async function painted(page: Page, root: Locator) {
  const lines = await root.evaluate((el) =>
    [...el.getClientRects()].map(({ x, y, width, height }) => ({ x, y, width, height })),
  );
  const all = [];
  for (const line of lines) {
    const image = await picture(page, {
      x: Math.round(line.x),
      y: Math.round(line.y + line.height / 2),
      width: Math.round(line.width),
      height: 1,
    });
    const red = Array.from({ length: image.width }, (_, x) => {
      const [r = 0, g = 0] = image.at(x, 0);
      return r - g > 20;
    });
    all.push({
      share: red.filter(Boolean).length / red.length,
      first: red.indexOf(true) / red.length,
      last: red.lastIndexOf(true) / red.length,
    });
  }
  return all;
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`runs line after line, and covers all of them (${dir})`, { tag: "@engines" }, async ({
    page,
  }) => {
    const root = await open(page, "Red", { dir });
    await hold(root, 0.5);
    const half = await painted(page, root);
    expect(half.length).toBeGreaterThan(2);
    expect(half[0]?.share).toBeGreaterThan(0.95);
    expect(half.at(-1)?.share).toBe(0);
    // The line it is on is marked from where one begins to read.
    const now = half.find(({ share }) => share > 0.03 && share < 0.95);
    if (now && dir === "ltr") expect(now.first).toBeLessThan(0.05);
    if (now && dir === "rtl") expect(now.last).toBeGreaterThan(0.95);
    await hold(root, 1);
    for (const { share } of await painted(page, root)) expect(share).toBeGreaterThan(0.95);
  });
}

test("takes 1.5 seconds at the most, or what it was given for a line", async ({ page }) => {
  const [long] = await animations(await open(page, "Phrase"));
  expect(long?.seconds).toBe(10);
  // Below the fold, because one that began before the script came keeps the length it has.
  const below = await open(page, "LongBelow");
  await expect(below).toHaveAttribute("data-reveal", "armed");
  await below.scrollIntoViewIfNeeded();
  await expect.poll(async () => (await animations(below)).length).toBe(1);
  const [four] = await animations(below);
  expect(four?.seconds).toBe(1.5);
});

test("moves no letter", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Place");
  const places = await page.locator("p").evaluateAll((all) =>
    all.map((p) => {
      const from = p.getBoundingClientRect();
      const range = document.createRange();
      const words = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      const found: number[] = [from.height];
      for (let node = words.nextNode(); node; node = words.nextNode()) {
        if (node.parentElement?.localName === "style") continue;
        range.selectNode(node);
        for (const { x, y, width } of range.getClientRects()) {
          found.push(Math.round(x), Math.round(y - from.y), Math.round(width));
        }
      }
      return found;
    }),
  );
  expect(places[0]?.length).toBeGreaterThan(10);
  expect(places[0]).toEqual(places[1]);
});

for (const dark of [false, true]) {
  test(`keeps 4.5:1 on every tone (${dark ? "dark" : "light"})`, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await open(page, "Still", { dark });
    const worst = await contrastNextToText(page, page.locator("mark"), [0]);
    expect(worst).toHaveLength(45);
    expect(Math.min(...worst)).toBeGreaterThan(4.5);
  });
}

test("stays on one line in a box that is as wide as its words", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Fitted");
  expect(await linesOf(page.locator("[data-glowyx-text-highlight]"))).toEqual(Array(12).fill(1));
});

test("doesn't add up where the lines of a heading are close together", async ({ page }) => {
  const root = await open(page, "Tight", { dark: true });
  expect(await root.evaluate((el) => el.getClientRects().length)).toBe(2);
  const worst = await contrastNextToText(page, page.locator("mark"), [0]);
  expect(worst).toHaveLength(2);
  expect(Math.min(...worst)).toBeGreaterThan(6);
});

test("comes and goes with the link around it, and leaves its line", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Links");
  const width = (mark: Locator) => mark.evaluate((el) => getComputedStyle(el).backgroundSize);
  const none = await width(root);
  await page.getByText("The way to").hover();
  await expect.poll(() => width(root)).not.toBe(none);
  await expect.poll(() => width(root)).toContain("100%");
  await page.mouse.move(0, 0);
  await expect.poll(() => width(root)).toBe(none);
  // By itself, away from any link, it answers for itself.
  const alone = page.getByText("nothing around it");
  await alone.hover();
  await expect.poll(() => width(alone)).toContain("100%");
});

test("comes with the focus of the link around it", async ({ page }) => {
  const root = await open(page, "Links");
  const width = () => root.evaluate((el) => getComputedStyle(el).backgroundSize);
  await page.keyboard.press("Tab");
  await expect.poll(width).toContain("100%");
});

test("waits until it is seen", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Below");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  await root.scrollIntoViewIfNeeded();
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(await root.evaluate((el) => el.getAnimations().length)).toBe(0);
});

test("is there from the start under reduced motion", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expectNothingMoves(page, () => open(page, "Phrase"));
});

test("an app's reset changes nothing about it", async ({ page }) => {
  const plain = await pieces(await open(page, "Phrase", { hydrate: "never" }), "text-highlight");
  const reset = await pieces(
    await open(page, "Phrase", { hydrate: "never", host: "reset" }),
    "text-highlight",
  );
  expect(reset).toEqual(plain);
});

test("is printed", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  const root = await open(page, "Phrase");
  const style = await root.evaluate((el) => {
    const { backgroundSize, printColorAdjust } = getComputedStyle(el);
    return { backgroundSize, printColorAdjust, running: el.getAnimations().length };
  });
  expect(style).toMatchObject({ printColorAdjust: "exact", running: 0 });
  expect(style.backgroundSize).toContain("100%");
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });
  test("it is the system's marked text", async ({ page }) => {
    const root = await open(page, "Phrase");
    const found = await root.evaluate((el) => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.cssText = "background:Mark;color:MarkText;forced-color-adjust:none";
      const [is, wanted] = [getComputedStyle(el), getComputedStyle(probe)];
      return {
        same: is.backgroundColor === wanted.backgroundColor && is.color === wanted.color,
        image: is.backgroundImage,
      };
    });
    expect(found).toEqual({ same: true, image: "none" });
  });
});
