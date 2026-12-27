import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, picture, testEffectPage } from "./page.js";

const everywhere = { tag: "@engines" };
const { open } = itemPage("animated-underline");
testEffectPage("animated-underline", open, { scene: "Links" });

const variants = ["draw", "center", "through", "retreat", "lift", "wave", "fill"];
/** How the line is drawn at the moment. */
const look = (line: Locator) =>
  line.evaluate((el) => {
    const { backgroundSize, backgroundPosition, textDecorationColor, textUnderlineOffset } =
      getComputedStyle(el);
    return [backgroundSize, backgroundPosition, textDecorationColor, textUnderlineOffset].join(" ");
  });
/** Waits until nothing moves any more. */
const rest = (page: Page) =>
  expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);

test(
  "the keyboard's focus and a pointer over the link's padding do the same",
  everywhere,
  async ({ page }) => {
    await open(page, "Links");
    for (const variant of variants) {
      const line = page.getByTestId(variant);
      const link = page.getByRole("link", { name: variant });
      const before = await look(line);
      await link.hover({ position: { x: 4, y: 4 } });
      await expect.poll(() => look(line)).not.toBe(before);
      await rest(page);
      const hovered = await look(line);
      await page.mouse.move(700, 500);
      await expect.poll(() => look(line), variant).toBe(before);
      await rest(page);
      // From the keyboard, or the browser doesn't call the focus visible.
      await page.keyboard.press("Shift");
      await link.focus();
      await expect.poll(() => look(line), variant).toBe(hovered);
      await link.blur();
      await rest(page);
    }
  },
);

test("a line that is left on the way turns round where it is", everywhere, async ({ page }) => {
  await open(page, "Slow");
  const width = () =>
    page
      .getByTestId("through")
      .evaluate((el) => Number.parseFloat(getComputedStyle(el).backgroundSize));
  await page.getByRole("link", { name: "through" }).hover();
  await expect.poll(width).toBeGreaterThan(30);
  await page.mouse.move(700, 500);
  const left = await width();
  await expect.poll(width).toBeLessThan(left - 5);
  expect(left).toBeGreaterThan(30);
  expect(left).toBeLessThan(100);
});

test("a link on several lines has each of them underlined", everywhere, async ({ page }) => {
  const root = await open(page, "TwoLines");
  const lines = await root.evaluate((el) =>
    [...el.getClientRects()].map(({ x, y, width, height }) => ({ x, y, width, height })),
  );
  expect(lines.length).toBeGreaterThan(1);
  for (const line of lines) {
    const { at, height } = await picture(page, {
      x: Math.ceil(line.x) + 1,
      y: Math.floor(line.y),
      width: Math.floor(line.width) - 2,
      height: Math.ceil(line.height),
    });
    const red = (x: number) =>
      Array.from({ length: height }, (_, y) => at(x, y)).filter(
        ([r = 0, g = 0, b = 0]) => r > 200 && g < 60 && b < 60,
      ).length;
    for (const share of [0.02, 0.5, 0.98]) {
      expect(red(Math.floor((line.width - 3) * share)), `${share}`).toBeGreaterThanOrEqual(3);
    }
  }
});

const luminance = (rgb: readonly number[]) => {
  const [r = 0, g = 0, b = 0] = rgb.map((value) =>
    value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: readonly number[], b: readonly number[]) => {
  const [one, two] = [luminance(a), luminance(b)];
  return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05);
};

for (const dark of [false, true]) {
  const mode = dark ? "dark" : "light";

  test(`words in the primary colour have 4.5:1 on fill: ${mode}`, everywhere, async ({ page }) => {
    await open(page, "Held", { dark });
    const fill = page.getByTestId("fill");
    const box = await fill.boundingBox();
    if (!box) throw new Error("Not drawn");
    // A corner of the background that no letter reaches, clear of its rounding and of the line.
    const { at } = await picture(page, { ...box, width: 8, height: 8 });
    const colour = await fill.evaluate((el) => {
      const canvas = document
        .createElement("canvas")
        .getContext("2d", { willReadFrequently: true });
      if (!canvas) throw new Error("No canvas");
      canvas.fillStyle = getComputedStyle(el).color;
      canvas.fillRect(0, 0, 1, 1);
      return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
    });
    expect(contrast(at(5, 1), colour)).toBeGreaterThanOrEqual(4.5);
  });

  test(`the faint line at rest has 3:1 on the page: ${mode}`, everywhere, async ({ page }) => {
    await open(page, "Thick", { dark });
    for (const variant of ["lift", "fill"]) {
      const box = await page.getByTestId(variant).boundingBox();
      if (!box) throw new Error("Not drawn");
      const { at, height } = await picture(page, {
        x: Math.round(box.x + box.width / 2),
        y: Math.floor(box.y + box.height) - 6,
        width: 1,
        height: 12,
      });
      const [ground = [], ...others] = Array.from({ length: height }, (_, y) =>
        at(0, height - 1 - y),
      );
      const best = Math.max(...others.slice(0, 7).map((rgb) => contrast(rgb, ground)));
      expect(best, variant).toBeGreaterThanOrEqual(3);
    }
  });
}

test("the wave is a wave, as thick as asked for", everywhere, async ({ page }) => {
  await open(page, "Held");
  const drawn = await page.getByTestId("wave").evaluate((el) => {
    const { textDecorationLine, textDecorationStyle, textDecorationThickness } =
      getComputedStyle(el);
    return [textDecorationLine, textDecorationStyle, textDecorationThickness];
  });
  expect(drawn).toEqual(["underline", "wavy", "4px"]);
});

test("on paper there is one line, also with backgrounds", everywhere, async ({ page }) => {
  for (const [scene, lines] of [
    ["Links", ["retreat", "lift", "fill"]],
    ["Held", variants],
  ] as const) {
    await open(page, scene);
    await page.emulateMedia({ media: "print" });
    for (const variant of variants) {
      const [image, line, color] = await page.getByTestId(variant).evaluate((el) => {
        const { backgroundImage, textDecorationLine, textDecorationColor } = getComputedStyle(el);
        return [backgroundImage, textDecorationLine, textDecorationColor];
      });
      const what = `${scene}, ${variant}`;
      expect(image, what).toBe("none");
      const seen = line === "underline" && !/(,|\/) ?0\)$/.test(color ?? "");
      expect(seen, what).toBe((lines as readonly string[]).includes(variant));
    }
    await page.emulateMedia({ media: null });
  }
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  test("a plain underline is there where a line would be", async ({ page }) => {
    await open(page, "Links");
    const decoration = (variant: string) =>
      page.getByTestId(variant).evaluate((el) => {
        const { textDecorationLine, textDecorationStyle } = getComputedStyle(el);
        return `${textDecorationLine} ${textDecorationStyle}`;
      });
    for (const variant of variants) {
      const always = ["retreat", "lift", "fill"].includes(variant);
      expect(await decoration(variant), variant).toBe(always ? "underline solid" : "none solid");
      await page.getByRole("link", { name: variant }).hover();
      expect(await decoration(variant), variant).toBe("underline solid");
    }
  });
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a tap leaves no line behind", async ({ page }) => {
    await open(page, "Links");
    const line = page.getByTestId("draw");
    const before = await look(line);
    await page.getByRole("link", { name: "draw" }).tap();
    await expect(page).toHaveURL(/#draw$/);
    await rest(page);
    expect(await look(line)).toBe(before);
  });
});
