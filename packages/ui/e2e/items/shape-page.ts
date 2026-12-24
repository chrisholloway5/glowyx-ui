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
  /** Lets things move as they do. By itself nothing does, so that a style can be read at once. */
  moving?: boolean;
}

const still = "*,*::before,*::after{transition:none!important;animation:none!important}";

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
    open: async (page: Page, scene: "Nested" | "Popups" | "Fields", options: ShapeOptions = {}) => {
      await open(page, scene, options);
      await page.addStyleTag({ content: options.moving ? css : `${css}${still}` });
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

/**
 * The same as somebody sees it: each colour by the pixel that it gives, however it is written, and without
 * the shadows and the outline that aren't there. So two ways to write one look are the same.
 */
export const seen = (element: Locator, ...names: string[]): Promise<string[]> =>
  element.evaluate((el, names) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("No 2D context");
    const pixel = (colour: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = colour;
      context.fillRect(0, 0, 1, 1);
      return `rgba(${[...context.getImageData(0, 0, 1, 1).data].join(" ")})`;
    };
    const all = getComputedStyle(el);
    return names.map((name) => {
      if (name.startsWith("outline") && all.outlineStyle === "none") return "none";
      const value = all
        .getPropertyValue(name)
        .replace(/\b(?:rgba?|okl(?:ch|ab)|color)\([^)]*\)/g, pixel);
      if (name !== "box-shadow") return value;
      return value
        .split(", ")
        .filter((shadow) => !/ 0\)/.test(shadow))
        .join(", ");
    });
  }, names);

export const height = async (element: Locator): Promise<number> =>
  Math.round(((await element.boundingBox())?.height ?? 0) * 100) / 100;

/**
 * The contrast of the element's own line, on one of its sides, from what is outside of it and from its own
 * fill: worked out from the colours as the browser has them, with what shines through mixed in.
 */
export const lineContrast = (element: Locator, side: "top" | "bottom") =>
  element.evaluate((el, side) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("No 2D context");
    const paint = (colour: string) => {
      context.fillStyle = colour;
      context.fillRect(0, 0, 1, 1);
    };
    /** How light what has been painted is, as WCAG counts it. */
    const light = () => {
      const [r = 0, g = 0, b = 0] = [...context.getImageData(0, 0, 1, 1).data].map((value) => {
        const share = value / 255;
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const around: string[] = [];
    for (let at = el.parentElement; at; at = at.parentElement)
      around.unshift(getComputedStyle(at).backgroundColor);
    paint("#fff");
    for (const colour of around) paint(colour);
    const outside = light();
    const own = getComputedStyle(el);
    paint(own.backgroundColor);
    const fill = light();
    paint(own.getPropertyValue(`border-${side}-color`));
    const line = light();
    const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return { outside: ratio(line, outside), inside: ratio(line, fill), fill: ratio(fill, outside) };
  }, side);
