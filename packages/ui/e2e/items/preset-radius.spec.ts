import { expect, type Page, test } from "@playwright/test";
import { inPart, shapePage, styles } from "./shape-page.js";

const { open, wear } = shapePage("preset-radius");
const everywhere = { tag: "@engines" };

/** The corners in pixels: a button's, a field's, a text box's, a card's and a badge's. */
const expected = {
  square: [0, 0, 0, 0, 0],
  sharp: [1.75, 1.75, 1.75, 2.5, 1.75],
  small: [5.25, 5.25, 5.25, 7.5, 5.25],
  medium: [40, 8.75, 8.75, 12.5, 40],
  round: [64, 14, 14, 20, 64],
  large: [96, 18, 18, 24, 96],
  pill: [96, 28, 21, 24, 96],
};
type Corners = keyof typeof expected;
const all = Object.keys(expected) as Corners[];

async function measured(page: Page, part: "outer" | "inner") {
  const found: number[] = [];
  for (const id of ["button", "input", "textarea", "card", "badge"])
    found.push(
      ...(await styles(inPart(page, part, id), "border-top-left-radius")).map(Number.parseFloat),
    );
  return found;
}

test("each style has its corners, also inside another one", everywhere, async ({ page }) => {
  await open(page, "Nested");
  expect(await measured(page, "outer"), "without a class").toEqual(expected.round);
  for (const outer of all) {
    const inner = all[(all.indexOf(outer) + 3) % all.length] ?? "round";
    await wear(page, { outer: `corners-${outer}`, inner: `corners-${inner}` });
    expect(await measured(page, "outer"), outer).toEqual(expected[outer]);
    expect(await measured(page, "inner"), `${inner} inside ${outer}`).toEqual(expected[inner]);
  }
});

test("a radio and a switch stay round, and a checkbox doesn't", async ({ page }) => {
  await open(page, "Nested");
  for (const corners of all) {
    await wear(page, { root: `corners-${corners}` });
    const share = (id: string) =>
      inPart(page, "outer", id).evaluate(
        (el) => Number.parseFloat(getComputedStyle(el).borderTopLeftRadius) / el.clientHeight,
      );
    expect(await share("switch"), corners).toBeGreaterThanOrEqual(0.5);
    expect(await share("radio"), corners).toBeGreaterThanOrEqual(0.5);
    expect(await share("checkbox"), corners).toBeLessThanOrEqual(0.45);
  }
});

test("a theme wins where it stands inside, and loses where it stands beside", async ({ page }) => {
  await open(page, "Nested");
  await page.addStyleTag({ content: "@layer theme { .theme-forest { --radius: 0.5rem } }" });
  await wear(page, { outer: "corners-small", inner: "theme-forest" });
  expect(await measured(page, "inner")).toEqual([32, 7, 7, 10, 32]);
  await wear(page, { outer: "corners-pill", inner: "theme-forest corners-sharp" });
  expect(await measured(page, "inner")).toEqual(expected.sharp);
});

/** How far an element's own corner reaches out of the corner of the box round it, in pixels. */
const beyondCorner = (page: Page, box: string, inside: string) =>
  page.evaluate(
    ([box = "", inside = ""]) => {
      const [outer, inner] = [document.querySelector(box), document.querySelector(inside)];
      if (!outer || !inner) throw new Error("Not there");
      const [around, own] = [outer.getBoundingClientRect(), inner.getBoundingClientRect()];
      const corner = (el: Element, { width, height }: DOMRect) =>
        Math.min(
          Number.parseFloat(getComputedStyle(el).borderTopLeftRadius),
          width / 2,
          height / 2,
        );
      const [far, near] = [corner(outer, around), corner(inner, own)];
      const x = own.left + near - (around.left + far);
      const y = own.top + near - (around.top + far);
      // Below or beside the curve the edge is straight.
      if (x >= 0 || y >= 0) return 0;
      return Math.max(0, Math.hypot(x, y) + near - far);
    },
    [box, inside],
  );

test("a menu's first row and a card's title stand clear of the corner", async ({ page }) => {
  await open(page, "Popups");
  for (const corners of all) {
    await wear(page, { root: `corners-${corners}` });
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(page.getByTestId("menu")).toBeVisible();
    await expect
      .poll(() => beyondCorner(page, "[data-testid=menu]", "[data-testid=menu-item]"), corners)
      .toBeLessThan(0.5);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("menu")).toBeHidden();
  }
  await open(page, "Nested");
  for (const corners of all) {
    await wear(page, { root: `corners-${corners}` });
    expect(
      await beyondCorner(page, "[data-testid=card]", "[data-testid=card] [data-slot=card-title]"),
      corners,
    ).toBe(0);
  }
});
