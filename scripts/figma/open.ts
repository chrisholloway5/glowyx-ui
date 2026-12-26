/** Opens a page of a piece in Chromium and reads it, by day and by night and with its variables dyed. */
import type { Browser, CDPSession, Page } from "@playwright/test";
import { build } from "vite";
import { openPiece } from "../../packages/ui/e2e/pieces/page.ts";
import type { Dyes } from "./dyes.ts";
import { fontFiles } from "./fonts.ts";
import type * as figmaRead from "./page/read.ts";
import type { Changes, RawBox, RawGradient, Rect, Styles } from "./page/read.ts";

declare global {
  interface Window {
    figmaRead: typeof figmaRead;
  }
}

export type Mode = "light" | "dark";

/** A `::before` or `::after`, which only the browser's tools can measure. */
export interface PseudoBox {
  box: Rect;
  turned?: true;
}

/** All that is known of some elements of a page. */
export interface Reading {
  /** One for each element that was asked for, null for one that shows nothing. */
  roots: (RawBox | null)[];
  pseudos: Readonly<Record<string, PseudoBox>>;
  gradients: Readonly<Record<string, RawGradient>>;
  light: Styles;
  dark: Styles;
  /** The same with the variables dyed, for each coat. */
  coats: readonly Dyed[];
}

export interface Dyed {
  /** With every colour dyed, by day and by night. */
  colours: Readonly<Record<Mode, Styles>>;
  /** With every length dyed, twice. */
  sizes: readonly [Styles, Styles];
}

let script: Promise<string> | undefined;

/** page/read.ts as one script. */
function readerScript(): Promise<string> {
  script ??= build({
    configFile: false,
    logLevel: "error",
    build: {
      write: false,
      minify: false,
      lib: {
        entry: new URL("./page/read.ts", import.meta.url).pathname.replace(/^\/(?=[A-Z]:)/i, ""),
        formats: ["iife"],
        name: "figmaRead",
      },
    },
  }).then((made) => {
    const [bundle] = [made].flat();
    if (!bundle || !("output" in bundle)) throw new Error("page/read.ts gave no script");
    return `${bundle.output[0].code}\nwindow.figmaRead = figmaRead;`;
  });
  return script;
}

export interface View {
  width?: number;
  height?: number;
  scale?: number;
}

/**
 * The page of a piece in the kit's fonts, with nothing moving, and the reader in it. The page is laid out
 * as Figma will show it: its figures aren't all equally wide, for a plugin can't ask for that, and lines
 * break where they are full, for Figma can't share a heading's words out between its lines.
 */
export async function openPage(
  browser: Browser,
  shown: { id: string; show: string },
  { width = 1280, height = 900, scale = 1 }: View = {},
): Promise<Page> {
  const css = `${await fontFiles()}
:root{--font-sans:Inter;--font-mono:"JetBrains Mono";--font-serif:"Source Serif 4"}
html body{font-family:Inter;-webkit-font-smoothing:antialiased}
*,*::before,*::after{font-variant-numeric:normal!important;font-feature-settings:normal!important;text-wrap-style:auto!important}`;
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: scale,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(60_000);
  await page.addInitScript((css) => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = css;
      document.head.append(style);
    });
  }, css);
  await openPiece(page, shown);
  await page.addScriptTag({ content: await readerScript() });
  await calm(page);
  return page;
}

/** Waits until the page is as it stays, and holds it there. */
export async function calm(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await window.probes.settle();
    for (const animation of document.getAnimations()) {
      if (animation.effect?.getComputedTiming().endTime === Number.POSITIVE_INFINITY)
        animation.cancel();
    }
    window.figmaRead.hold();
    await window.probes.frames(2);
  });
}

interface DomNode {
  backendNodeId: number;
  attributes?: string[];
  children?: DomNode[];
  pseudoElements?: (DomNode & { pseudoType?: string })[];
  contentDocument?: DomNode;
}

/** The boxes of these pseudo-elements, named "12::before". */
async function measurePseudos(
  tools: CDPSession,
  wanted: readonly string[],
): Promise<Record<string, PseudoBox>> {
  if (wanted.length === 0) return {};
  const { root } = (await tools.send("DOM.getDocument", { depth: -1 })) as { root: DomNode };
  const ids = new Map<string, number>();
  const walk = (node: DomNode) => {
    const at = node.attributes?.indexOf("data-figma") ?? -1;
    if (at >= 0) {
      for (const { pseudoType, backendNodeId } of node.pseudoElements ?? [])
        ids.set(`${node.attributes?.[at + 1]}::${pseudoType}`, backendNodeId);
    }
    for (const child of node.children ?? []) walk(child);
  };
  walk(root);
  const found: Record<string, PseudoBox> = {};
  for (const key of wanted) {
    const backendNodeId = ids.get(key);
    if (backendNodeId === undefined) continue;
    try {
      const { model } = await tools.send("DOM.getBoxModel", { backendNodeId });
      const [x1 = 0, y1 = 0, x2 = 0, y2 = 0, x3 = 0, y3 = 0, x4 = 0, y4 = 0] = model.border;
      const xs = [x1, x2, x3, x4];
      const ys = [y1, y2, y3, y4];
      const [x, y] = [Math.min(...xs), Math.min(...ys)];
      found[key] = {
        box: [x, y, Math.max(...xs) - x, Math.max(...ys) - y],
        ...((Math.abs(y1 - y2) > 0.01 || x2 < x1 || y4 < y1) && { turned: true as const }),
      };
    } catch {
      // It has no box: nothing of it is drawn.
    }
  }
  return found;
}

const setMode = (page: Page, mode: Mode) =>
  page.evaluate((mode) => window.probes.setMode(mode === "dark" ? "dark" : ""), mode);

/** Marks the elements at these places among those that a selector finds. Gives how many it finds. */
export const markAt = (
  page: Page,
  selector: string,
  at: readonly number[],
  mark: string,
): Promise<number> =>
  page.evaluate(
    ([selector, at, mark]) => {
      const all = [...document.querySelectorAll(selector)];
      for (const index of at) all[index]?.setAttribute(mark, "");
      return all.length;
    },
    [selector, at, mark] as const,
  );

const IDLE = "data-figma-idle";
/**
 * Empties the elements that a selector finds, all but these. They keep their size, so that nothing else
 * moves. A page of variants has thousands of elements, and the browser works out the style of each anew
 * whenever a variable changes, unless it isn't shown.
 */
export async function onlyAt(page: Page, selector: string, at: readonly number[]): Promise<void> {
  await page.evaluate(
    ([selector, at, idle]) => {
      const wanted = new Set(at);
      const others = [...document.querySelectorAll<HTMLElement>(selector)]
        .filter((_, index) => !wanted.has(index))
        .map((element) => [element, element.getBoundingClientRect()] as const);
      for (const [element, { width, height }] of others) {
        element.setAttribute(idle, "");
        const size = { width: `${width}px`, height: `${height}px` };
        Object.assign(element.style, { boxSizing: "border-box", flex: "none", ...size });
      }
      const sheet = document.createElement("style");
      sheet.textContent = `[${idle}]>*{display:none!important}`;
      document.head.append(sheet);
    },
    [selector, at, IDLE] as const,
  );
}

/** Styles with what has changed in them. */
const changed = (styles: Styles, changes: Changes): Styles =>
  Object.fromEntries(
    Object.entries(styles).map(([key, values]) => {
      const other = new Map(changes[key]);
      return [key, other.size > 0 ? values.map((value, at) => other.get(at) ?? value) : values];
    }),
  );

/** Reads every element that a selector finds, and their styles in each light. */
export async function readPage(page: Page, selector: string, dyes: Dyes): Promise<Reading> {
  const tools = await page.context().newCDPSession(page);
  try {
    await page.evaluate(() => {
      window.figmaRead.unfold();
      window.figmaRead.forget();
    });
    const [roots, gradients, wanted] = await page.evaluate(
      (selector) =>
        [
          window.figmaRead.read(selector),
          window.figmaRead.gradients(),
          window.figmaRead.pseudos(),
        ] as const,
      selector,
    );
    const pseudos = await measurePseudos(tools, wanted);
    const light = await page.evaluate((wanted) => window.figmaRead.styles(wanted), wanted);
    const look = async (values: Readonly<Record<string, string>> | null) =>
      changed(
        light,
        await page.evaluate(
          ([values, wanted]) => {
            window.figmaRead.dye(null);
            if (values) window.figmaRead.dye(values);
            return window.figmaRead.changes(wanted);
          },
          [values, wanted] as const,
        ),
      );
    const byDay: Styles[] = [];
    const sizes: (readonly [Styles, Styles])[] = [];
    for (const coat of dyes.coats) {
      byDay.push(await look(coat.colours));
      sizes.push([await look(coat.sizes[0]), await look(coat.sizes[1])]);
    }
    await setMode(page, "dark");
    const dark = await look(null);
    const byNight: Styles[] = [];
    for (const coat of dyes.coats) byNight.push(await look(coat.colours));
    await setMode(page, "light");
    await page.evaluate(() => window.figmaRead.dye(null));
    const coats = sizes.map((sizes, at) => ({
      colours: { light: byDay[at] as Styles, dark: byNight[at] as Styles },
      sizes,
    }));
    return { roots, pseudos, gradients, light, dark, coats };
  } finally {
    await tools.detach();
  }
}

/** What each expression comes to on an empty page, by day and by night. */
export async function resolveValues(
  page: Page,
  asked: readonly (readonly [property: string, value: string])[],
): Promise<Record<Mode, string[]>> {
  const light = await page.evaluate((asked) => window.figmaRead.resolve(asked), asked);
  await setMode(page, "dark");
  const dark = await page.evaluate((asked) => window.figmaRead.resolve(asked), asked);
  await setMode(page, "light");
  return { light, dark };
}
