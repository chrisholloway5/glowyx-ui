import { expect, type Locator, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { computedColor, fixture } from "../support.js";

const open = fixture("../items/skeleton-layouts.fixture");

const height = (locator: Locator) =>
  locator.evaluate((element) => element.getBoundingClientRect().height);
const css = (locator: Locator, property: string) =>
  locator.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
/** Size of the element, and place and size of all that is in it: a click may have scrolled the page. */
const boxes = (locator: Locator) =>
  locator.evaluate((element) => {
    const from = element.getBoundingClientRect();
    return [element, ...element.querySelectorAll("*:not(style)")].map((child) => {
      const { x, y, width, height } = child.getBoundingClientRect();
      return `${child.tagName} ${x - from.x} ${y - from.y} ${width} ${height}`;
    });
  });
/** The colour in the middle of an element, as the page shows it. */
async function colour(page: Page, name: string): Promise<number[]> {
  const png = await page.getByTestId(name).screenshot({ animations: "disabled" });
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) * 3;
  return [...data.subarray(at, at + 3)];
}

test("each skeleton is as high as what it stands for", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  for (const size of ["sm", "md", "lg"]) {
    const text = await height(page.getByTestId(`${size} text`));
    expect(await height(page.getByTestId(`${size} skeleton`)), size).toBeCloseTo(text, 0);
  }
  const row = await height(page.getByTestId("row"));
  // Not the first: the lines of a table's rows are shared, and it has none above it.
  expect(await height(page.getByTestId("skeleton row").nth(1))).toBeCloseTo(row, 0);
  const cards = page.getByTestId("skeleton cards").locator("[data-slot=skeleton-card]");
  expect(await height(cards.first())).toBeCloseTo(await height(page.getByTestId("card")), 0);
});

test("a card is never wider than the room there is", async ({ page }) => {
  await open(page);
  const cards = page.getByTestId("narrow cards").locator("[data-slot=skeleton-card]");
  expect(await cards.first().evaluate((card) => card.getBoundingClientRect().width)).toBe(200);
});

for (const animation of ["pulse", "shimmer", "none"]) {
  test(`nothing moves when loading ends, ${animation}`, { tag: "@engines" }, async ({ page }) => {
    await open(page);
    const fit = page.getByTestId(animation);
    const before = await boxes(fit);
    expect(before.length).toBeGreaterThan(10);
    await page.getByRole("button", { name: `Turn ${animation}` }).click();
    await expect(fit).not.toHaveAttribute("data-loading");
    expect(await boxes(fit)).toEqual(before);
  });
}

test("sample words aren't read or reached by Tab", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const turn = page.getByRole("button", { name: "Turn pulse" });
  await expect(page.getByRole("button", { name: "Reply" })).toHaveCount(0);
  await turn.focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "After pulse" })).toBeFocused();

  await turn.click();
  await expect(page.getByRole("button", { name: "Reply" })).toHaveCount(1);
  await turn.focus();
  await page.keyboard.press("Tab");
  // Safari's Tab goes past links, to the first button.
  await expect(page.getByTestId("pulse").locator(":focus")).toHaveCount(1);
});

test("words get a bar, pictures and buttons a block, and what is kept neither", {
  tag: "@engines",
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const muted = await computedColor(page, "var(--muted)");
  const figure = page.getByTestId("figure");
  expect(await css(figure, "color")).toBe("rgba(0, 0, 0, 0)");
  expect(await css(figure, "text-decoration-line")).toBe("line-through");
  expect(await css(figure, "text-decoration-color")).toBe(muted);

  const kept = page.getByTestId("kept");
  expect(await css(kept, "color")).not.toBe("rgba(0, 0, 0, 0)");
  // Nor on what is around it, whose line would go through the title as well.
  for (const around of [kept, kept.locator(".."), page.getByTestId("marks")]) {
    expect(await css(around, "text-decoration-line")).toBe("none");
  }

  const swatch = page.getByTestId("swatch");
  expect(await css(swatch, "background-color")).toBe(muted);
  expect(await css(page.getByTestId("chart"), "background-color")).toBe(muted);
  await expect(page.getByTestId("part")).toBeHidden();

  expect(await colour(page, "shown picture")).toEqual([255, 0, 0]);
  const [red = 0, green = 0, blue = 0] = await colour(page, "covered picture");
  // The muted grey of light mode.
  expect(Math.min(red, green, blue)).toBeGreaterThan(220);
});

test("one shimmer runs through a group and leaves a kept title alone", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const mask = (locator: Locator) => css(locator, "mask-image");
  expect(await mask(page.getByTestId("shimmer"))).toContain("linear-gradient");
  expect(await mask(page.getByTestId("shimmer").locator("p, div").first())).toBe("none");
  const row = page.getByTestId("skeleton row").first();
  expect(await mask(row.locator("td").first())).toContain("linear-gradient");

  expect(await mask(page.getByTestId("figure"))).toContain("linear-gradient");
  expect(await mask(page.getByTestId("unit"))).toBe("none");
  const kept = page.getByTestId("kept");
  for (const around of [kept, kept.locator(".."), page.getByTestId("marks")]) {
    expect(await mask(around)).toBe("none");
  }
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`the shimmer follows the text, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    await open(page, { dir });
    const direction = dir === "ltr" ? "normal" : "reverse";
    for (const name of ["shimmer", "figure"]) {
      expect(await css(page.getByTestId(name), "animation-direction"), name).toBe(direction);
    }
    // The second cell goes on where the first one ends, on whichever side it is.
    const cells = page.getByTestId("skeleton row").first().locator("td");
    const starts = await cells.evaluateAll((all) =>
      all.map((cell) => {
        const [animation] = cell.getAnimations();
        if (!animation) throw new Error("it doesn't move");
        animation.pause();
        animation.currentTime = 0;
        return Number.parseFloat(getComputedStyle(cell).maskPosition);
      }),
    );
    expect(starts).toEqual(dir === "ltr" ? [80, 100] : [20, 0]);
  });
}

test("a shimmer in a table hides no row", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const bar = page.getByTestId("skeleton row").first().locator("[data-slot=skeleton]").first();
  // Before the band comes: WebKit draws nothing of a tr that has a mask.
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = 0;
    }
  });
  const { data } = await sharp(await bar.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({
      resolveWithObject: true,
    });
  expect(Math.min(...data)).toBeLessThan(245);
});

test("a shimmer hides no row under a kept head", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = 0;
    }
  });
  // Not the whole cell: the line of the row would do for a bar.
  const words = page.getByTestId("words under a kept head");
  const { data } = await sharp(await words.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  // The bar is a little darker than the page, which is over 250.
  expect(Math.min(...data)).toBeLessThan(245);
});

test("no colour of the content shows through", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const muted = await computedColor(page, "var(--muted)");
  const fit = page.getByTestId("colours");
  expect(await css(page.getByTestId("link button"), "background-color")).toBe(muted);
  // Its words are painted by its background.
  expect(await css(page.getByTestId("gradient"), "background-image")).toBe("none");
  expect(await css(fit.locator("[data-slot=slider-track]"), "background-color")).toBe(muted);
  await expect(fit.locator("[data-slot=slider-range]")).toBeHidden();
  expect(await css(page.getByTestId("native"), "filter")).toContain("grayscale(1)");
});

test("a kept element stays in something that would be one block", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("kept in a button")).toBeVisible();
  expect(await css(page.getByTestId("beside it"), "text-decoration-line")).toBe("line-through");
  expect(await css(page.getByTestId("card to press"), "background-color")).toBe("rgba(0, 0, 0, 0)");
});

test("nothing moves with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  test("sample words stay hidden, with a thin line in their place", async ({ page }) => {
    await open(page);
    const figure = page.getByTestId("figure");
    expect(await css(figure, "color")).toBe("rgba(0, 0, 0, 0)");
    expect(await css(figure, "text-decoration-color")).toBe(await computedColor(page, "GrayText"));
    expect(await css(page.getByTestId("swatch"), "outline-style")).toBe("solid");
    expect(await css(page.getByTestId("kept"), "color")).toBe(
      await computedColor(page, "CanvasText"),
    );
  });
});
