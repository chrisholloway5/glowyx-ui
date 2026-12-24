import { expect, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

// Reduced motion, so that nothing is read while it fades in.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const open = fixture("scope", "body { background: var(--background); color: var(--foreground) }");

/**
 * Every text that can be read, by the part it is in, with its contrast against what is painted behind
 * it: the fills of the elements around it, one over the other, at their opacity.
 */
function texts(page: Page) {
  return page.evaluate(() => {
    type Color = [r: number, g: number, b: number, a: number];
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("no canvas");
    const parse = (color: string): Color => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: Color, under: Color): Color => {
      const a = top[3] + under[3] * (1 - top[3]);
      const mix = (i: 0 | 1 | 2) => a && (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a;
      return [mix(0), mix(1), mix(2), a];
    };
    const luminance = (color: Color) => {
      const [r, g, b] = color.slice(0, 3).map((value) => {
        const c = value / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      }) as [number, number, number];
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (el: Element, color: string) => {
      let text = parse(color);
      let fill: Color = [0, 0, 0, 0];
      for (let box: Element | null = el; box; box = box.parentElement) {
        const { backgroundColor, opacity } = getComputedStyle(box);
        const own = parse(backgroundColor);
        text = over(text, own);
        fill = over(fill, own);
        text[3] *= Number(opacity);
        fill[3] *= Number(opacity);
      }
      const white: Color = [255, 255, 255, 1];
      const [a, b] = [luminance(over(text, white)), luminance(over(fill, white))];
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };

    const found: { part: string; text: string; ratio: number }[] = [];
    const add = (el: Element, text: string, color: string) => {
      const part = el.closest("[data-slot]")?.getAttribute("data-slot") ?? "the page";
      found.push({ part, text, ratio: Math.round(contrast(el, color) * 100) / 100 });
    };
    for (const el of document.querySelectorAll("body *")) {
      const { color, clipPath, backgroundClip } = getComputedStyle(el);
      // What is out of use may be faint. Words for screen readers only are clipped to nothing, and
      // Gradient Text shows its background through the letters.
      if (el.closest(":disabled, [data-disabled], [aria-disabled=true]")) continue;
      if (!el.checkVisibility({ visibilityProperty: true })) continue;
      if (clipPath === "inset(50%)" || backgroundClip === "text") continue;
      // A chart's or a slider's: its value is a position, not a text.
      if (el.matches("input[type=range]")) continue;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
        if (el.value) add(el, el.value, color);
        else if (el.placeholder) {
          add(el, el.placeholder, getComputedStyle(el, "::placeholder").color);
        }
        continue;
      }
      const text = Array.from(el.childNodes)
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent)
        .join("")
        .trim();
      if (text) add(el, text, color);
    }
    return found;
  });
}

/** A text in each popup. */
const popups = [
  "alert-dialog-title",
  "combobox-item",
  "dialog-title",
  "drawer-title",
  "menu-item",
  "popover-title",
  "preview-card-content",
  "select-item-text",
  "toast-title",
  "tooltip-content",
];

for (const mode of ["light", "dark"] as const) {
  test(`every text keeps 4.5:1 on what is behind it in ${mode} mode`, async ({ page }) => {
    await open(page, { dark: mode === "dark" });
    await page.getByRole("button", { name: "Open every popup" }).click();
    for (const part of popups) {
      await expect(page.locator(`[data-slot=${part}]`).first(), part).toBeVisible();
    }
    await expect(page.locator("[data-starting-style]")).toHaveCount(0);
    const found = await texts(page);
    expect(found.map(({ part }) => part)).toEqual(
      expect.arrayContaining(["button", "badge", "input", "select-value", ...popups]),
    );
    expect(found.filter(({ ratio }) => ratio < 4.5)).toEqual([]);
  });
}
