import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/scroll-fade.fixture");

/** How deep the fade is at a side, in px. */
const left = (box: Locator, side: string) =>
  box.evaluate(
    (el, side) =>
      Math.min(32, Number.parseFloat(el.style.getPropertyValue(`--glowyx-scroll-fade-${side}`))),
    side,
  );

const scrollTo = (box: Locator, to: ScrollToOptions) =>
  box.evaluate((el, to) => el.scrollTo(to), to);

for (const variant of ["mask", "shadow", "line"]) {
  test(`fades where there is more, and not at the ends: ${variant}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page);
    const box = page.getByTestId(variant);
    expect(await left(box, "top")).toBe(0);
    expect(await left(box, "bottom")).toBe(32);
    await scrollTo(box, { top: 300 });
    await expect.poll(() => left(box, "top")).toBe(32);
    await scrollTo(box, { top: 9999 });
    await expect.poll(() => left(box, "bottom")).toBe(0);
    expect(await left(box, "top")).toBe(32);
  });
}

test("the pane of the shade covers what is seen, and moves nothing", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const heights = await Promise.all(
    ["mask", "shadow"].map((id) => page.getByTestId(id).evaluate((el) => el.scrollHeight)),
  );
  expect(heights[1]).toBe(heights[0]);
  const pane = await page.getByTestId("shadow").evaluate((el) => {
    const { width, height, pointerEvents } = getComputedStyle(el, "::before");
    return [width, height, pointerEvents, `${el.clientWidth}px`, `${el.clientHeight}px`];
  });
  expect(pane.slice(0, 2)).toEqual(pane.slice(3));
  expect(pane[2]).toBe("none");
});

test("begins at the right in a right-to-left page", { tag: "@engines" }, async ({ page }) => {
  await open(page, { dir: "rtl" });
  const box = page.getByTestId("sideways");
  expect(await left(box, "right")).toBe(0);
  expect(await left(box, "left")).toBe(32);
  await scrollTo(box, { left: -9999 });
  await expect.poll(() => left(box, "left")).toBe(0);
  expect(await left(box, "right")).toBe(32);
});

test("a row that takes the focus stands clear of the fade", async ({ page }) => {
  await open(page);
  const box = page.getByTestId("buttons");
  await box.getByRole("button").first().focus();
  for (let i = 0; i < 12; i += 1) await page.keyboard.press("Tab");
  const row = page.getByRole("button", { name: "Row 13", exact: true });
  await expect(row).toBeFocused();
  const [inside, outside] = await Promise.all([row.boundingBox(), box.boundingBox()]);
  if (!inside || !outside) throw new Error("Neither may be hidden.");
  expect(inside.y + inside.height).toBeLessThanOrEqual(outside.y + outside.height - 31);
});

test("the arrow keys scroll it where nothing inside takes the focus", async ({ page }) => {
  await open(page);
  const box = page.getByTestId("mask");
  await expect(box).toHaveAttribute("tabindex", "0");
  await box.focus();
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => box.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await expect(page.getByTestId("buttons")).not.toHaveAttribute("tabindex");
  await expect(page.getByTestId("short")).not.toHaveAttribute("tabindex");
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  test("every look is a line", async ({ page }) => {
    await open(page);
    for (const variant of ["mask", "shadow", "line"]) {
      const look = await page.getByTestId(variant).evaluate((el) => ({
        mask: getComputedStyle(el).maskImage,
        pane: getComputedStyle(el, "::before").display,
        size: getComputedStyle(el, "::before").backgroundSize,
      }));
      expect(look.mask).toBe("none");
      expect(look.pane).toBe("block");
      expect(look.size).toContain("1px");
    }
  });
});
