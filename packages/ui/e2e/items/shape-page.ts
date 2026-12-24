import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { itemPage, type OpenOptions } from "./page.js";

const themes = join(import.meta.dirname, "../../src/themes");

export interface ShapeOptions extends OpenOptions {
  /** Classes of the html element, which reach the popups too. */
  root?: string;
  /** Classes of the part round everything in the scene "Nested". */
  outer?: string;
  /** Classes of the part inside it. */
  inner?: string;
}

/**
 * The fixture that the settings of shape and feel share, with the file of one of them after styles.css, as an
 * app without Tailwind has it. Call this once at the top of a spec.
 */
export function shapePage(id: string) {
  const { open } = itemPage("preset-shapes");
  const css = readFileSync(join(themes, `${id}.css`), "utf8");

  /** Gives the classes, also to a page that is open already. */
  async function wear(page: Page, { root = "", outer = "", inner = "" }: ShapeOptions) {
    await page.evaluate(
      ({ root, outer, inner }) => {
        const html = document.documentElement;
        const dark = html.classList.contains("dark") ? "dark" : "";
        html.className = `${dark} ${root}`.trim();
        for (const [id, name] of [
          ["outer", outer],
          ["inner", inner],
        ])
          document.querySelector(`[data-testid=${id}]`)?.setAttribute("class", name ?? "");
      },
      { root, outer, inner },
    );
  }

  return {
    wear,
    open: async (page: Page, scene: "Nested" | "Popups", options: ShapeOptions = {}) => {
      await open(page, scene, options);
      await page.addStyleTag({ content: css });
      await wear(page, options);
    },
  };
}

/** A part of the scene "Nested" by its test id, in the outer part itself or in the inner one. */
export const inPart = (page: Page, part: "outer" | "inner", id: string): Locator =>
  page.locator(
    part === "inner"
      ? `[data-testid=inner] [data-testid="${id}"]`
      : `[data-testid=outer] > :not([data-testid=inner]) [data-testid="${id}"]`,
  );

/** What the browser works out for some properties of an element, in the order asked for. */
export const styles = (element: Locator, ...names: string[]): Promise<string[]> =>
  element.evaluate((el, names) => {
    const all = getComputedStyle(el);
    return names.map((name) => all.getPropertyValue(name));
  }, names);

export const height = async (element: Locator): Promise<number> =>
  Math.round(((await element.boundingBox())?.height ?? 0) * 100) / 100;
