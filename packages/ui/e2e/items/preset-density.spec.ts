import { expect, type Page, test } from "@playwright/test";
import { height, inPart, shapePage, styles } from "./shape-page.js";

const { open, wear } = shapePage("preset-density");
const everywhere = { tag: "@engines" };

/** The heights of what is pressed or read in each density, in pixels. */
const expected = {
  compact: { "button-sm": 28, button: 32, "button-lg": 36, input: 32, select: 32, "cell-md": 32 },
  cozy: { "button-sm": 28, button: 36, "button-lg": 40, input: 36, select: 36, "cell-md": 36 },
  normal: { "button-sm": 32, button: 40, "button-lg": 44, input: 40, select: 40, "cell-md": 40 },
  touch: { "button-sm": 40, button: 48, "button-lg": 56, input: 48, select: 48, "cell-md": 48 },
};
type Density = keyof typeof expected;
const all = Object.keys(expected) as Density[];

async function measured(page: Page, part: "outer" | "inner") {
  const found: Record<string, number> = {};
  for (const id of Object.keys(expected.normal)) {
    const element = inPart(page, part, id);
    // Without the line between two rows, which stands half in each of them.
    found[id] = id.startsWith("cell")
      ? await element.evaluate((cell) => cell.clientHeight)
      : Math.round(await height(element));
  }
  return found;
}

test("each density has its heights, also inside another one", everywhere, async ({ page }) => {
  await open(page, "Nested");
  expect(await measured(page, "outer"), "without a class").toEqual(expected.normal);
  for (const outer of all) {
    const inner = all[(all.indexOf(outer) + 2) % all.length] ?? "normal";
    await wear(page, { outer: `density-${outer}`, inner: `density-${inner}` });
    expect(await measured(page, "outer"), outer).toEqual(expected[outer]);
    expect(await measured(page, "inner"), `${inner} inside ${outer}`).toEqual(expected[inner]);
  }
});

test("each field is as high as the buttons of its size", everywhere, async ({ page }) => {
  await open(page, "Fields");
  for (const density of all) {
    await wear(page, { root: `density-${density}` });
    const { "button-sm": sm, button: md, "button-lg": lg } = expected[density];
    const other = await page.locator("[data-field]").evaluateAll(
      (fields, heights) =>
        fields
          .map((field) => ({
            name: field.getAttribute("data-field") ?? "",
            height: Math.round(field.getBoundingClientRect().height),
          }))
          .filter(({ name, height }) => height !== heights[name.split(" ")[1] ?? ""])
          .map(({ name, height }) => `${name}: ${height}px`),
      { sm, md, lg } as Record<string, number>,
    );
    expect(other, `${density}, where ${sm}, ${md} and ${lg}px are right`).toEqual([]);
  }
});

test("cards, gaps and marks go along, and the text keeps its size", async ({ page }) => {
  await open(page, "Nested");
  const texts: unknown[] = [];
  const pads: Record<string, unknown> = {};
  for (const density of all) {
    await wear(page, { root: `density-${density}` });
    const part = (id: string) => inPart(page, "outer", id);
    pads[density] = [
      ...(await styles(part("card"), "padding-top")),
      ...(await styles(part("cell-md"), "padding-left")),
      ...(await styles(part("checkbox"), "width")),
      ...(await styles(part("switch"), "height")),
    ];
    texts.push(
      await page
        .locator("[data-testid=outer] *")
        .evaluateAll((all) => all.map((el) => getComputedStyle(el).fontSize)),
    );
  }
  expect(pads).toEqual({
    compact: ["16px", "6px", "16px", "24px"],
    cozy: ["20px", "8px", "16px", "24px"],
    normal: ["24px", "12px", "16px", "24px"],
    touch: ["24px", "16px", "20px", "32px"],
  });
  for (const sizes of texts) expect(sizes).toEqual(texts[0]);
});

test("no density makes a target lower than 24px, or cuts a label", async ({ page }) => {
  await open(page, "Nested");
  const targets = page
    .locator("[data-testid=outer]")
    .locator("button, input, select, textarea, [role=checkbox], [role=radio], [role=switch]");
  /** With what the element draws around itself to be pressed too, as a checkbox does. */
  const heights = () =>
    targets.evaluateAll((all) =>
      (all as HTMLElement[])
        .filter((el) => el.offsetParent && el.offsetHeight > 1)
        .map((el) => {
          const above = Number.parseFloat(getComputedStyle(el, "::after").top) || 0;
          return el.offsetHeight - 2 * Math.min(0, above);
        }),
    );
  const usual = await heights();
  expect(usual.length).toBeGreaterThan(30);
  for (const density of all) {
    await wear(page, { root: `density-${density}` });
    const now = await heights();
    expect(
      now.filter((each, at) => each < Math.min(24, usual[at] ?? 0)),
      density,
    ).toEqual([]);
    const cut = await page
      .locator("[data-testid=outer] button")
      .evaluateAll((all) =>
        all.filter((el) => el.scrollHeight > el.clientHeight + 1).map((el) => el.textContent),
      );
    expect(cut, density).toEqual([]);
  }
});

test("a menu and a dialog take the density of the page", async ({ page }) => {
  await open(page, "Popups");
  for (const [density, row, pad] of [
    ["compact", 28, "16px"],
    ["normal", 32, "24px"],
    ["touch", 44, "24px"],
  ] as const) {
    await wear(page, { root: `density-${density}` });
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(page.getByTestId("menu")).toBeVisible();
    await expect.poll(() => height(page.getByTestId("menu-item")), density).toBe(row);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("menu")).toBeHidden();
    await page.getByRole("button", { name: "Dialog" }).click();
    await expect(page.getByTestId("dialog")).toHaveCSS("padding-top", pad);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("dialog")).toBeHidden();
  }
});

test.describe("under a finger", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("compact is as cozy, unless it is forced", async ({ page }) => {
    await open(page, "Nested", { outer: "density-compact" });
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    expect(await height(inPart(page, "outer", "button"))).toBe(36);
    await wear(page, { outer: "density-compact density-force" });
    expect(await height(inPart(page, "outer", "button"))).toBe(32);
    await wear(page, { outer: "density-touch" });
    expect(await height(inPart(page, "outer", "button"))).toBe(48);
  });
});
