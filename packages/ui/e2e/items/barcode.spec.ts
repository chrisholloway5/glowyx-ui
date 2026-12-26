import { expect, type Locator, type Page, test } from "@playwright/test";
import { encodeBarcode } from "../../src/lib/barcode-encode.js";
import { computedColor } from "../support.js";
import { codes } from "./barcode.fixture.js";
import { itemPage, picture } from "./page.js";

const { open } = itemPage("barcode");
const names = Object.keys(codes) as (keyof typeof codes)[];

const barsOf = (code: Locator) => code.locator("[data-slot=barcode-bars]");

/**
 * What a scanner's line meets halfway up the bars, with the empty edges: `1` for a dark pixel, `0` for a
 * white one and `?` for one between the two.
 */
async function scan(page: Page, code: Locator, turned = false): Promise<string> {
  const bars = barsOf(code);
  await bars.scrollIntoViewIfNeeded();
  const box = await bars.boundingBox();
  if (!box) throw new Error("There are no bars");
  const [x, y] = [Math.floor(box.x), Math.floor(box.y)];
  const clip = turned
    ? { x: x + Math.floor(box.width / 2), y, width: 1, height: Math.ceil(box.height) }
    : { x, y: y + Math.floor(box.height / 2), width: Math.ceil(box.width), height: 1 };
  const { at } = await picture(page, clip);
  return Array.from({ length: clip.width * clip.height }, (_, place) => {
    const [r = 0, g = 0, b = 0] = turned ? at(0, place) : at(place, 0);
    if (Math.min(r, g, b) > 250) return "0";
    // The primary colour is dark too, and none of its bars may be paler than the others.
    return Math.max(r, g, b) < 140 ? "1" : "?";
  }).join("");
}

/** What it should meet: every bar and every gap as many whole pixels wide as the standard says. */
function expected(name: keyof typeof codes, unit: number): string {
  const { value, format } = codes[name];
  const { bars, quiet } = encodeBarcode(value, format);
  return `${"0".repeat(quiet[0])}${bars}${"0".repeat(quiet[1])}`.replace(/./g, (bit) =>
    bit.repeat(unit),
  );
}

for (const [scene, turned] of [
  ["Upright", false],
  ["Above", false],
  ["Turned", true],
] as const) {
  test(`every bar is whole pixels wide, black on white: ${scene}`, { tag: "@engines" }, async ({
    page,
  }) => {
    // The server's page is all there is: no script has to run.
    await open(page, scene, { dark: true, hydrate: "never" });
    for (const name of names) {
      const code = page.locator(`[data-code=${name}]`);
      expect(await scan(page, code, turned), name).toBe(expected(name, 2));
    }
  });
}

test("the bars are sharp where the code starts between two pixels", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "BetweenPixels");
  for (const name of names) {
    const line = await scan(page, page.locator(`[data-code=${name}]`));
    const { bars } = encodeBarcode(codes[name].value, codes[name].format);
    // Half of the first pixel is the page's, and of the last one.
    expect(line.slice(1, -1).replace(/^0+|0+$/g, ""), name).toBe(bars);
  }
});

test("a pale theme colour gets dark, and the page's own rule for pictures changes nothing", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Primary");
  for (const name of names) {
    expect(await scan(page, page.locator(`[data-code=${name}]`)), name).toBe(expected(name, 2));
  }
  const ink = await barsOf(page.locator("[data-code=ean-13]"))
    .locator("path")
    .evaluate((path) => getComputedStyle(path).fill);
  expect(ink).not.toBe(await computedColor(page, "#000"));
});

test("it stays black on white in forced colours and on paper", async ({ page }) => {
  await open(page, "Upright", { dark: true });
  await page.emulateMedia({ media: "print" });
  expect(await scan(page, page.locator("[data-code=ean-13]"))).toBe(expected("ean-13", 2));
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active", colorScheme: "dark" } });

  test("it stays black on white, on a label that turns dark too", async ({ page }) => {
    await open(page, "OnALabel");
    expect(await scan(page, page.locator("[data-code=ean-13]"))).toBe(expected("ean-13", 2));
    await open(page, "Upright", { dark: true });
    expect(await scan(page, page.locator("[data-code=ean-13]"))).toBe(expected("ean-13", 2));
    await expect(page.locator("[data-code=ean-13] [data-slot=barcode-value]")).toHaveCSS(
      "color",
      "rgb(0, 0, 0)",
    );
  });
});

test("each digit stands under its own bars, in any font", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Digits");
  const found = await page.locator("[data-slot=barcode]").evaluateAll((all) =>
    all.map((code) => {
      const bars = code.querySelector("[data-slot=barcode-bars]") as SVGSVGElement;
      const box = bars.getBoundingClientRect();
      const [left = 0, top = 0, wide = 0, high = 0] = (bars.getAttribute("viewBox") ?? "")
        .split(" ")
        .map(Number);
      const turned = bars.querySelector("path")?.hasAttribute("transform");
      const places: number[] = [];
      for (const group of code.querySelectorAll("[data-slot=barcode-value] span")) {
        const text = group.firstChild as Text;
        for (let at = 0; at < text.length; at += 1) {
          const range = document.createRange();
          range.setStart(text, at);
          range.setEnd(text, at + 1);
          const digit = range.getBoundingClientRect();
          // The letter spacing behind a digit belongs to it, so its first edge is the one to go by.
          const from = turned
            ? top + ((digit.top - box.top) / box.height) * high
            : left + ((digit.left - box.left) / box.width) * wide;
          places.push(from);
        }
      }
      return { name: code.getAttribute("data-code"), places };
    }),
  );
  const starts: Record<string, number[]> = {
    "ean-13": [-10, 3, 10, 17, 24, 31, 38, 50, 57, 64, 71, 78, 85],
    "ean-8": [3, 10, 17, 24, 36, 43, 50, 57],
    "upc-a": [-9, 10, 17, 24, 31, 38, 50, 57, 64, 71, 78, 97],
  };
  expect(found).toHaveLength(18);
  for (const { name, places } of found) {
    const cells = starts[name ?? ""] ?? [];
    expect(places).toHaveLength(cells.length);
    // What is left of its seven bars is the same on both sides, so all digits are as far from their edge.
    const [first = 0] = places.map((place, at) => place - (cells[at] ?? 0));
    expect(first, name ?? "").toBeGreaterThan(0);
    expect(first, name ?? "").toBeLessThan(2.5);
    for (const [at, place] of places.entries()) {
      expect(Math.abs(place - (cells[at] ?? 0) - first), `${name} ${at}`).toBeLessThan(0.5);
    }
  }
});

test("nothing scrolls where there is room", { tag: "@engines" }, async ({ page }) => {
  for (const scene of ["Upright", "Turned", "Digits"]) {
    await open(page, scene);
    const scrolling = await page.locator("[data-slot=barcode]").evaluateAll((all) =>
      all
        .filter((code) => {
          code.scrollTo(100, 100);
          return code.scrollLeft > 0 || code.scrollTop > 0;
        })
        .map((code) => code.outerHTML.slice(0, 300)),
    );
    expect(scrolling, scene).toEqual([]);
  }
});

test("one press selects the whole value, without the gaps between its groups", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Upright");
  for (const name of names) {
    await page.locator(`[data-code=${name}] [data-slot=barcode-value]`).click();
    expect(await page.evaluate(() => getSelection()?.toString()), name).toBe(codes[name].value);
  }
});

test("in a box that is too narrow it scrolls, keeps its size, and says so in development", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page, "Narrow", { head: "KeepWarnings" });
  for (const name of ["grid", "flex"]) {
    const code = page.locator(`[data-code=${name}]`);
    expect((await code.boundingBox())?.width, name).toBe(280);
    expect((await barsOf(code).boundingBox())?.width, name).toBe(330);
    await code.evaluate((box) => box.scrollTo(1000, 0));
    expect(await code.evaluate((box) => box.scrollLeft), name).toBe(58);
  }
  expect((await barsOf(page.locator("[data-code=turned]")).boundingBox())?.height).toBe(330);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const said = () => page.evaluate(() => (window as unknown as { said: string[] }).said);
  await expect
    .poll(said)
    .toEqual([
      "Glowyx UI: a Barcode is 338px wide and its box has 280px, so it can't be scanned. It never shrinks: give it more room, a smaller moduleWidth or a shorter value.",
    ]);
});

test("a value in large text breaks, and nothing of it is cut off or lies on the bars", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "LargeText");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const faults = await page.locator("[data-slot=barcode]").evaluateAll((all) =>
    all.flatMap((code, at) => {
      const plate = code.getBoundingClientRect();
      const bars = (
        code.querySelector("[data-slot=barcode-bars]") as SVGSVGElement
      ).getBoundingClientRect();
      const text = document.createRange();
      text.selectNodeContents(code.querySelector("[data-slot=barcode-value]") as Element);
      const words = text.getBoundingClientRect();
      const inside =
        words.left >= plate.left - 0.5 &&
        words.right <= plate.right + 0.5 &&
        words.top >= plate.top - 0.5 &&
        words.bottom <= plate.bottom + 0.5;
      // The digits of a product stand between its longer bars.
      const apart =
        at === 3 ||
        words.top >= bars.bottom ||
        words.bottom <= bars.top ||
        words.right <= bars.left ||
        words.left >= bars.right;
      return inside && apart ? [] : [`${at}: ${JSON.stringify({ plate, bars, words })}`];
    }),
  );
  expect(faults).toEqual([]);
});

test("beside a long text it keeps its width and its height", async ({ page }) => {
  await open(page, "InARow");
  const box = await page.locator("[data-code=ean-13]").boundingBox();
  expect(box?.width).toBe(234);
  expect(box?.height).toBeLessThan(110);
});
