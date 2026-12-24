import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { themeRule } from "../../../../scripts/theme/write-css.ts";

/** The prebuilt styles, as an app without Tailwind imports them. */
export const styles = readFileSync(join(import.meta.dirname, "../../dist/styles.css"), "utf8");

/** The file of a preset or a mode. */
export const sheetOf = (id: string) =>
  readFileSync(join(import.meta.dirname, `../../src/themes/${id}.css`), "utf8");

/** A theme with a few colours of its own, as a theme's file writes it. */
export const theme = (
  name: string,
  light: Readonly<Record<string, string>>,
  dark: Readonly<Record<string, string>>,
) => `@layer theme { ${themeRule(name, { light, dark })} }`;

/** An empty page with these stylesheets, in this order. */
export const openWith = (page: Page, ...css: string[]) =>
  page.setContent(
    `<!doctype html><html><head>${css
      .map((each) => `<style>${each}</style>`)
      .join("")}</head><body></body></html>`,
  );

/**
 * What these colours are in the innermost of some elements, given by their classes from the outside in:
 * "dark > brand-teal", with the page's own first. Each as the red, green, blue and alpha of a pixel.
 */
export const paintedIn = (
  page: Page,
  classes: string,
  colours: readonly string[],
): Promise<string[]> =>
  page.evaluate(
    ([names = "", ...wanted]) => {
      const [html = "", ...parts] = names.split(" > ");
      document.documentElement.className = html;
      document.body.replaceChildren();
      let last: HTMLElement = document.body;
      for (const part of [...parts, ""]) {
        const inner = document.createElement("div");
        inner.className = part;
        last.append(inner);
        last = inner;
      }
      const brush = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      if (!brush) throw new Error("no canvas");
      return wanted.map((colour) => {
        last.style.color = "";
        last.style.color = colour;
        brush.clearRect(0, 0, 1, 1);
        brush.fillStyle = getComputedStyle(last).color;
        brush.fillRect(0, 0, 1, 1);
        return brush.getImageData(0, 0, 1, 1).data.join(" ");
      });
    },
    [classes, ...colours],
  );
