import { expect, type Page, test } from "@playwright/test";
import { computedColor, fixture } from "../support.js";

const open = fixture("../items/labelled-separator.fixture");

/** A separator's box, those of its two lines, and the one of its words' text. */
const measure = (page: Page, name: string) =>
  page.getByTestId(name, { exact: true }).evaluate((el) => {
    const box = (of: Element | Range) => {
      const { left, right, top, bottom, width, height } = of.getBoundingClientRect();
      return { left, right, top, bottom, width, height };
    };
    const text = document.createRange();
    text.selectNodeContents(el.querySelector("[data-slot=separator-label]") ?? el);
    const [first, last] = el.querySelectorAll("[data-slot=separator-line]");
    if (!first || !last) throw new Error("no lines");
    return { all: box(el), first: box(first), last: box(last), text: box(text) };
  });

const css = (page: Page, name: string, property: string) =>
  page
    .getByTestId(name, { exact: true })
    .evaluate(
      (el, property) =>
        [el, ...el.querySelectorAll("[data-slot=separator-line]")].map((each) =>
          getComputedStyle(each).getPropertyValue(property),
        ),
      property,
    );

test.describe("at 320 px", () => {
  test.use({ viewport: { width: 320, height: 800 } });

  test("long words leave a line on both sides", { tag: "@engines" }, async ({ page }) => {
    await open(page);
    for (const name of ["sentence", "word"]) {
      const { all, first, last, text } = await measure(page, name);
      expect(first.width, name).toBeGreaterThanOrEqual(16);
      expect(last.width, name).toBeGreaterThanOrEqual(16);
      expect(first.height, name).toBe(1);
      expect(text.left, name).toBeGreaterThanOrEqual(first.right + 11);
      expect(text.right, name).toBeLessThanOrEqual(last.left - 11);
      expect(text.height, name).toBeGreaterThan(30);
      expect(all.right, name).toBeLessThanOrEqual(320);
    }
  });
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`${dir}: a short line stays before the words, and a fade runs out at the outer ends`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, { dir });
    const start = await measure(page, "start");
    expect(start.first.width).toBe(16);
    expect(start.last.width).toBeGreaterThan(200);
    const end = await measure(page, "end");
    expect(end.last.width).toBe(16);
    const outer =
      dir === "ltr" ? start.first.left - start.all.left : start.all.right - start.first.right;
    expect(outer).toBe(0);
    const [, first, last] = await css(page, "start", "mask-image");
    expect(first).toContain(dir === "ltr" ? "90deg" : "270deg");
    expect(last).toContain(dir === "ltr" ? "270deg" : "90deg");
  });

  test.describe(`${dir}, in forced colours`, () => {
    test.use({ forcedColors: "active" });

    test("a fade is a solid line", async ({ page }) => {
      await open(page, { dir });
      const text = await computedColor(page, "CanvasText");
      expect(await css(page, "bare fade", "mask-image")).toEqual(["none"]);
      expect(await css(page, "bare fade", "background-color")).toEqual([text]);
      expect((await css(page, "start", "mask-image")).slice(1)).toEqual(["none", "none"]);
      expect((await css(page, "start", "background-color")).slice(1)).toEqual([text, text]);
      // Lines in a colour of the caller's show as well.
      expect((await css(page, "coloured", "background-color")).slice(1)).toEqual([text, text]);
    });
  });
}

test("the lines take the border colour set on the Separator", async ({ page }) => {
  await open(page);
  const red = "rgb(255, 0, 0)";
  expect((await css(page, "coloured", "background-color")).slice(1)).toEqual([red, red]);
});

test("a heading looks like the other words", async ({ page }) => {
  await open(page);
  const heading = page.getByRole("heading", { name: "Today" });
  await expect(heading).toHaveCSS("font-size", "14px");
  await expect(heading).toHaveCSS("font-weight", "500");
});

test("words to press are 24px high and as far from the lines as others", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: "More" });
  const box = await button.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(24);
  expect(box?.width).toBeGreaterThanOrEqual(24);
  await expect(button).toHaveCSS("font-size", "12px");
  // The ring has room around the words.
  await expect(button).toHaveCSS("padding-left", "6px");
  const { first, last, text } = await measure(page, "button");
  expect(text.left - first.right).toBeCloseTo(12, 0);
  expect(last.left - text.right).toBeCloseTo(12, 0);
  // In the middle of the line, too.
  expect((text.top + text.bottom) / 2).toBeCloseTo(first.top + 0.5, 0);

  const quiet = await button.evaluate((el) => getComputedStyle(el).color);
  await button.hover();
  await expect(button).toHaveCSS("color", await computedColor(page, "var(--foreground)"));
  expect(quiet).not.toBe(await computedColor(page, "var(--foreground)"));
});

test("a single letter to press is 24px wide, with the letter in its middle", async ({ page }) => {
  await open(page);
  const link = page.getByRole("link", { name: "1", exact: true });
  const { width, off } = await link.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(el);
    const text = range.getBoundingClientRect();
    return { width: box.width, off: (text.left + text.right - box.left - box.right) / 2 };
  });
  expect(width).toBeGreaterThanOrEqual(24);
  expect(off).toBeCloseTo(0, 0);
});

test("a Button keeps its own look", async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: "Load earlier" });
  await expect(button).toHaveCSS("height", "32px");
  await expect(button).toHaveCSS("padding-left", "14px");
  await button.hover();
  await expect(button).toHaveCSS("color", await computedColor(page, "var(--primary-foreground)"));
});

test("without a SeparatorLabel, a long word breaks too", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  const { all, last } = await measure(page, "bare word");
  expect(last.width).toBeGreaterThanOrEqual(16);
  expect(last.right).toBeLessThanOrEqual(all.right);
});

test("a class of the caller's wins, and a button out of use looks it", async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: "Out of use" });
  await expect(button).toHaveCSS("padding-left", "16px");
  await expect(button).toHaveCSS("opacity", "0.5");
  await expect(button).toHaveCSS("cursor", "not-allowed");
});

test("in a Stack it fills across, and down between columns without breaking its word", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 900 });
  await open(page);
  const across = await measure(page, "across");
  expect(across.all.width).toBe((await page.getByTestId("column").boundingBox())?.width);

  const down = await measure(page, "down");
  expect(down.all.height).toBe((await page.getByTestId("row").boundingBox())?.height);
  expect(down.first.width).toBe(1);
  expect(down.first.height).toBeGreaterThan(40);
  expect(down.last.height).toBeCloseTo(down.first.height, 0);
  // One line of text, upright.
  expect(down.text.height).toBeLessThan(25);
  expect(down.text.top).toBeGreaterThan(down.first.bottom);
});
