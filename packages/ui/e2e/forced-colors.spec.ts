import { expect, type Page, test } from "@playwright/test";
import { computedColor, fixture } from "./support.js";

/**
 * Windows High Contrast. The browser draws no shadows in it, so focus shows by an outline alone. The
 * last test takes the same walk in ordinary colours, where focus is a ring.
 */
test.use({ forcedColors: "active" });

const open = fixture("forced-colors");

/** What shows the focus at each press of Tab: the control, or the frame drawn round it. */
const stops = [
  "button",
  "a",
  "badge",
  "breadcrumbs-link",
  "pagination-link",
  "preview-card-trigger",
  "input",
  "textarea",
  "checkbox",
  "radio-group-item",
  "switch",
  "slider-thumb",
  "select-trigger",
  "combobox-frame",
  "number-field",
  "toggle",
  "toggle",
  "tabs-trigger",
  "tabs-content",
  "accordion-trigger",
  "collapsible-trigger",
  "scroll-area-viewport",
  "table-container",
  "table-sort-button",
  "line-chart-plot",
  "bar-chart-plot",
];

/**
 * Each element that draws an outline, by data-slot or tag, whether focus is on it or inside it, and
 * whether its colour can be seen: Tailwind's outline-hidden is transparent, and only the browser's
 * own colours, which forced-color-adjust turns off, make it show.
 */
function outlines(page: Page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>("body *")).flatMap((el) => {
      const own = getComputedStyle(el);
      // A hidden input, such as a slider's, is clipped to nothing, and its outline with it.
      if (own.clipPath === "inset(50%)") return [];
      // An accordion's trigger draws its outline on a box inside it.
      const before = getComputedStyle(el, "::before");
      return [own, ...(before.content === "none" ? [] : [before])]
        .filter((s) => s.outlineStyle !== "none" && Number.parseFloat(s.outlineWidth) > 0)
        .map((s) => ({
          part: el.dataset.slot ?? el.localName,
          focused: el.contains(document.activeElement),
          seen: !/^rgba\(.*, 0\)$/.test(s.outlineColor),
        }));
    }),
  );
}

/** Opens the page with every stop in the Tab order. */
async function openAll(page: Page) {
  await open(page);
  // The charts and the table join the Tab order once they have measured themselves.
  await expect(page.locator("[data-slot=table-container]")).toHaveAttribute("tabindex", "0");
  await expect(page.locator("[data-slot=scroll-area-viewport]")).toHaveAttribute("tabindex", "0");
}

test("only the focused control is outlined, as Tab moves along", async ({ page }) => {
  await openAll(page);
  expect(await outlines(page), "before any focus").toEqual([]);
  for (const [i, part] of stops.entries()) {
    await page.keyboard.press("Tab");
    expect(await outlines(page), `Tab ${i + 1}`).toEqual([{ part, focused: true, seen: true }]);
  }
});

/**
 * Each element that draws a ring at least 3px wide in the ring colour, by data-slot or tag, and
 * whether focus is on it or inside it.
 */
function rings(page: Page, color: string) {
  return page.evaluate(
    (color) =>
      Array.from(document.querySelectorAll<HTMLElement>("body *")).flatMap((el) =>
        // An accordion's trigger draws its ring on a box inside it, as an outline.
        [getComputedStyle(el), getComputedStyle(el, "::before")]
          .filter(({ boxShadow, outlineStyle, outlineWidth, outlineColor }) => {
            // A ring clear of its control is wider by the gap, which has a shadow of its own.
            const [, ring = ""] = boxShadow.split(`${color} 0px 0px 0px `);
            const outline = outlineStyle === "solid" && outlineColor === color ? outlineWidth : "";
            return Number.parseFloat(ring) >= 3 || Number.parseFloat(outline) >= 3;
          })
          .map(() => ({
            part: el.dataset.slot ?? el.localName,
            focused: el.contains(document.activeElement),
          })),
      ),
    color,
  );
}

test.describe("in ordinary colours", () => {
  // Reduced motion, so that no ring is read while it fades in or out.
  test.use({ forcedColors: "none", contextOptions: { reducedMotion: "reduce" } });

  test("only the focused control has a ring, as Tab moves along", async ({ page }) => {
    await openAll(page);
    const color = await computedColor(page, "var(--ring)");
    expect(await rings(page, color), "before any focus").toEqual([]);
    for (const [i, part] of stops.entries()) {
      await page.keyboard.press("Tab");
      // Soft, so one run reports every control without its ring.
      expect.soft(await rings(page, color), `Tab ${i + 1}`).toEqual([{ part, focused: true }]);
    }
  });
});
