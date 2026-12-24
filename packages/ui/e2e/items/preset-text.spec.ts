import { expect, type Page, test } from "@playwright/test";
import { height, inPart, shapePage, styles } from "./shape-page.js";

const { open, wear } = shapePage("preset-text");
const everywhere = { tag: "@engines" };

/** Each class with its factor. */
const sizes = { small: 0.9375, normal: 1, large: 1.125, largest: 1.25 } as const;
const names = Object.keys(sizes) as (keyof typeof sizes)[];

/** What the text of each part is by itself, in pixels. */
const parts = {
  button: 14,
  "button-sm": 13,
  "button-lg": 16,
  toggle: 14,
  label: 14,
  input: 14,
  "input-sm": 13,
  textarea: 14,
  select: 14,
  tab: 14,
  badge: 12,
  alert: 14,
  accordion: 14,
  "cell-md": 14,
  heading: 0,
  text: 14,
};

const textOf = async (page: Page, part: "outer" | "inner", id: string) => {
  const [size = ""] = await styles(inPart(page, part, id), "font-size");
  return Number.parseFloat(size);
};

/** Nothing over 12px goes under it. */
const expected = (own: number, factor: number) => Math.max(Math.min(own, 12), own * factor);

test("every text follows, also in a part inside another", everywhere, async ({ page }) => {
  await open(page, "Nested");
  const own: Record<string, number> = {};
  for (const id of Object.keys(parts)) own[id] = await textOf(page, "outer", id);
  for (const [id, size] of Object.entries(parts)) if (size) expect(own[id], id).toBe(size);
  for (const [at, outer] of names.entries()) {
    const inner = names[(at + 1) % names.length] ?? "normal";
    await wear(page, { outer: `letters-${outer}`, inner: `letters-${inner}` });
    for (const [id, size] of Object.entries(own)) {
      expect
        .soft(await textOf(page, "outer", id), `${id}, ${outer}`)
        .toBeCloseTo(expected(size, sizes[outer]), 1);
      expect
        .soft(await textOf(page, "inner", id), `${id}, ${inner} in ${outer}`)
        .toBeCloseTo(expected(size, sizes[inner]), 1);
    }
  }
});

test("a theme's own factor counts as well", everywhere, async ({ page }) => {
  await open(page, "Nested", { root: "letters-large", outer: "theme-roomy" });
  await page.addStyleTag({ content: ".theme-roomy { --glowyx-type-base: 1.2 }" });
  for (const id of ["button", "label", "text", "badge"] as const)
    expect(await textOf(page, "outer", id), id).toBeCloseTo(parts[id] * 1.125 * 1.2, 1);
});

test("a value of one's own does for any size in between", async ({ page }) => {
  await open(page, "Nested", { root: "letters-normal" });
  await page.evaluate(() =>
    document.documentElement.style.setProperty("--glowyx-type-scale", "1.0625"),
  );
  expect(await textOf(page, "outer", "text")).toBeCloseTo(14 * 1.0625, 1);
  expect(await textOf(page, "outer", "button")).toBeCloseTo(14 * 1.0625, 1);
});

test("the largest text has room in every control, with the browser's text doubled too", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page, "Nested", { root: "letters-largest" });
  for (const root of ["100%", "200%"]) {
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = size;
    }, root);
    for (const id of [
      "button-sm",
      "button",
      "button-lg",
      "toggle",
      "input-sm",
      "input",
      "select",
      "tab",
      "badge",
    ]) {
      const part = inPart(page, "outer", id);
      const cut = await part.evaluate((el) => el.scrollHeight - el.clientHeight);
      expect.soft(cut, `${id}, ${root}`).toBeLessThanOrEqual(1);
      const [size = "0"] = await styles(part, "font-size");
      expect
        .soft(await height(part), `${id}, ${root}`)
        .toBeGreaterThan(Number.parseFloat(size) * 1.2);
    }
  }
});

test("a field on a phone has 16px or more in each", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "Nested");
  for (const name of names) {
    await wear(page, { root: `letters-${name}` });
    for (const id of ["input", "input-sm", "input-lg", "textarea", "native-select"]) {
      const size = await textOf(page, "outer", id);
      expect(size, `${id}, ${name}`).toBeGreaterThanOrEqual(16);
      if (name === "largest") expect(size, `${id}, ${name}`).toBe(20);
    }
  }
});
