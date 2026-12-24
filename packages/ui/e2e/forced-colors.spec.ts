import { expect, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

/** Windows High Contrast. The browser draws no shadows in it, so focus shows by an outline alone. */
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
    Array.from(document.querySelectorAll<HTMLElement>("body *"))
      .filter((el) => {
        // A hidden input, such as a slider's, is clipped to nothing, and its outline with it.
        if (getComputedStyle(el).clipPath === "inset(50%)") return false;
        // An accordion's trigger draws its outline on a box inside it.
        const before = getComputedStyle(el, "::before");
        return [getComputedStyle(el), ...(before.content === "none" ? [] : [before])].some(
          (s) => s.outlineStyle !== "none" && Number.parseFloat(s.outlineWidth) > 0,
        );
      })
      .map((el) => ({
        part: el.dataset.slot ?? el.localName,
        focused: el.contains(document.activeElement),
        seen: !/^rgba\(.*, 0\)$/.test(getComputedStyle(el).outlineColor),
      })),
  );
}

test("only the focused control is outlined, as Tab moves along", async ({ page }) => {
  await open(page);
  // The charts and the table join the Tab order once they have measured themselves.
  await expect(page.locator("[data-slot=table-container]")).toHaveAttribute("tabindex", "0");
  await expect(page.locator("[data-slot=scroll-area-viewport]")).toHaveAttribute("tabindex", "0");
  expect(await outlines(page), "before any focus").toEqual([]);
  for (const [i, part] of stops.entries()) {
    await page.keyboard.press("Tab");
    expect(await outlines(page), `Tab ${i + 1}`).toEqual([{ part, focused: true, seen: true }]);
  }
});
