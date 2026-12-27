/** Opens a page of a piece in Chromium and reads it, by day and by night and with its variables dyed. */
import type { Browser, CDPSession, Page } from "@playwright/test";
import { build } from "vite";
import { openPiece } from "../../packages/ui/e2e/pieces/page.ts";
import { familyOf } from "./draft.ts";
import type { Dyes } from "./dyes.ts";
import { fontFiles, kitFonts } from "./fonts.ts";
import type * as figmaRead from "./page/read.ts";
import type { Changes, RawBox, RawGradient, Rect, Styles, Turned } from "./page/read.ts";
import { moving } from "./recipes.ts";

declare global {
  interface Window {
    figmaRead: typeof figmaRead;
  }
}

export type Mode = "light" | "dark";

/** A `::before`, an `::after` or the mark of a list, which only the browser's tools can measure. */
export interface PseudoBox {
  box: Rect;
  /** What is written in it, with a place for each line. */
  words?: { text: string; lines: readonly Rect[] };
  turned?: Turned;
}

/** All that is known of some elements of a page. */
export interface Reading {
  /** One for each element that was asked for, null for one that shows nothing. */
  roots: (RawBox | null)[];
  pseudos: Readonly<Record<string, PseudoBox>>;
  gradients: Readonly<Record<string, RawGradient>>;
  /** How much larger or smaller than its sheet says an element is shown, where it isn't as large. */
  scales: Readonly<Record<string, number>>;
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

/** When and where every page is opened, so that what shows the time looks the same in each run. */
const NOW = "2026-12-24T09:41:00Z";
const HERE = { timezoneId: "UTC", locale: "en-US" };

/**
 * The page of a piece in the kit's fonts, with nothing moving, and the reader in it. The page is laid out
 * as Figma will show it: its figures aren't all equally wide, for a plugin can't ask for that.
 */
export async function openPage(
  browser: Browser,
  shown: { id: string; show: string },
  { width = 1280, height = 900, scale = 1 }: View = {},
): Promise<Page> {
  const css = `${await fontFiles()}
:root{--font-sans:Inter;--font-mono:"JetBrains Mono";--font-serif:"Source Serif 4"}
html body{font-family:Inter;-webkit-font-smoothing:antialiased}
*,*::before,*::after{font-variant-numeric:normal!important;font-feature-settings:normal!important}`;
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: scale,
    reducedMotion: moving.has(shown.id) ? "no-preference" : "reduce",
    ...HERE,
  });
  page.setDefaultTimeout(60_000);
  await page.clock.setFixedTime(NOW);
  await page.addInitScript((css) => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = css;
      document.head.append(style);
    });
  }, css);
  await openPiece(page, shown);
  await inKitFonts(page);
  await page.addScriptTag({ content: await readerScript() });
  await calm(page);
  return page;
}

/** Lays words in a font of the system out in the one that the kit has in its place, or they'd get other lines there. */
async function inKitFonts(page: Page): Promise<void> {
  const others = await page.evaluate((known) => {
    const all = [...document.querySelectorAll("body *")].map((element) =>
      getComputedStyle(element),
    );
    const names = new Set(all.map(({ fontFamily }) => fontFamily));
    return [...names].filter(
      (name) => !known.some((font) => name.replaceAll('"', "").startsWith(font)),
    );
  }, Object.values(kitFonts));
  if (others.length === 0) return;
  await page.evaluate(
    (fonts) => {
      const all = [...document.querySelectorAll<HTMLElement>("body *")];
      const found = all.map(
        (element) => [element, fonts[getComputedStyle(element).fontFamily]] as const,
      );
      for (const [element, font] of found)
        if (font) element.style.setProperty("font-family", `"${font}"`, "important");
    },
    Object.fromEntries(others.map((name) => [name, kitFonts[familyOf(name)]])),
  );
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
    // A field that takes the focus by itself may lie further down.
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    await window.probes.frames(2);
  });
}

/** The words of pseudo-elements and where they stand, named "12::marker". Only a snapshot of the page tells. */
async function pseudoWords(tools: CDPSession): Promise<{
  words: Map<string, { text: string; lines: Rect[] }>;
  ids: Map<string, number>;
}> {
  const { documents, strings } = await tools.send("DOMSnapshot.captureSnapshot", {
    computedStyles: [],
  });
  const words = new Map<string, { text: string; lines: Rect[] }>();
  const ids = new Map<string, number>();
  const [page] = documents;
  if (!page) return { words, ids };
  const { nodes, layout, textBoxes } = page;
  const word = (index: number | undefined) => strings[index ?? -1] ?? "";
  const names = new Map<number, string>();
  nodes.pseudoType?.index.forEach((node, at) => {
    const about = nodes.attributes?.[nodes.parentIndex?.[node] ?? -1] ?? [];
    const mark = about.findIndex((name, place) => place % 2 === 0 && word(name) === "data-figma");
    if (mark < 0) return;
    const name = `${word(about[mark + 1])}::${word(nodes.pseudoType?.value[at])}`;
    names.set(node, name);
    ids.set(name, nodes.backendNodeId?.[node] ?? -1);
  });
  // A stretch of letters may lie in several boxes, one for each line.
  textBoxes.layoutIndex.forEach((place, at) => {
    const name = names.get(layout.nodeIndex[place] ?? -1);
    const [x = 0, y = 0, width = 0, height = 0] = textBoxes.bounds[at] ?? [];
    if (name === undefined || width === 0) return;
    const start = textBoxes.start[at] ?? 0;
    const text = word(layout.text[place]).slice(start, start + (textBoxes.length[at] ?? 0));
    const found = words.get(name) ?? { text: "", lines: [] };
    words.set(name, found);
    found.text += text;
    const last = found.lines.at(-1);
    if (last && Math.abs(last[1] - y) < 0.6)
      found.lines.splice(-1, 1, [last[0], last[1], x + width - last[0], last[3]]);
    else found.lines.push([x, y, width, height]);
  });
  return { words, ids };
}

/** How a box is turned whose upper and whose left side run along these two. */
function turnedBy(right: readonly [number, number], down: readonly [number, number]): Turned {
  const [width, height] = [Math.hypot(...right) || 1, Math.hypot(...down) || 1];
  const matrix = [right[0] / width, right[1] / width, down[0] / height, down[1] / height] as const;
  return { matrix, size: [width, height] };
}

/** The boxes of these pseudo-elements, and what is written in them. */
async function measurePseudos(
  tools: CDPSession,
  wanted: readonly string[],
): Promise<Record<string, PseudoBox>> {
  if (wanted.length === 0) return {};
  const { words, ids } = await pseudoWords(tools);
  const found: Record<string, PseudoBox> = {};
  for (const key of wanted) {
    const backendNodeId = ids.get(key);
    if (backendNodeId === undefined) continue;
    const said = words.get(key);
    try {
      const { model } = await tools.send("DOM.getBoxModel", { backendNodeId });
      const [x1 = 0, y1 = 0, x2 = 0, y2 = 0, x3 = 0, y3 = 0, x4 = 0, y4 = 0] = model.border;
      const xs = [x1, x2, x3, x4];
      const ys = [y1, y2, y3, y4];
      const [x, y] = [Math.min(...xs), Math.min(...ys)];
      found[key] = {
        box: [x, y, Math.max(...xs) - x, Math.max(...ys) - y],
        ...((Math.abs(y1 - y2) > 0.01 || x2 < x1 || y4 < y1) && {
          turned: turnedBy([x2 - x1, y2 - y1], [x4 - x1, y4 - y1]),
        }),
        ...(said && { words: said }),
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
    await page.evaluate(async (selector) => {
      window.figmaRead.unfold();
      window.figmaRead.forget();
      await window.figmaRead.noteMissing(selector);
      window.figmaRead.noteFaint(selector);
    }, selector);
    await setMode(page, "dark");
    await page.evaluate(() => window.figmaRead.noteNightly());
    await setMode(page, "light");
    const [roots, scales, gradients, wanted] = await page.evaluate(
      (selector) =>
        [
          window.figmaRead.read(selector),
          window.figmaRead.scales(),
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
    for (const coat of dyes.coats) byDay.push(await look(coat.colours));
    await setMode(page, "dark");
    const dark = await look(null);
    const byNight: Styles[] = [];
    for (const coat of dyes.coats) byNight.push(await look(coat.colours));
    await setMode(page, "light");
    // Other sizes come last, and each to a page that has settled: a bar hides the buttons that no longer
    // fit, and shows them again a moment later.
    const sized = async (values: Readonly<Record<string, string>>) => {
      const styles = await look(values);
      await page.evaluate(async () => {
        window.figmaRead.dye(null);
        await window.probes.frames(2);
      });
      return styles;
    };
    const sizes: (readonly [Styles, Styles])[] = [];
    for (const coat of dyes.coats)
      sizes.push([await sized(coat.sizes[0]), await sized(coat.sizes[1])]);
    const coats = sizes.map((sizes, at) => ({
      colours: { light: byDay[at] as Styles, dark: byNight[at] as Styles },
      sizes,
    }));
    return { roots, pseudos, gradients, scales, light, dark, coats };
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
