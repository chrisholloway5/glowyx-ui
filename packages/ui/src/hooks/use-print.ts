"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

export interface UsePrintOptions {
  /** What the browser offers as the file's name. Default the page's title. */
  title?: string | undefined;
  /**
   * The paper, as CSS's `@page` has it: `"A4"`, `"letter landscape"`, `"62mm 29mm"`. With `auto` for
   * the height, as in `"80mm auto"`, a sheet is as long as the element. Default what people choose.
   */
  page?: string | undefined;
  /** The margin of the paper, such as `"12mm"`. Default the browser's, and none on an `auto` sheet. */
  margin?: string | undefined;
  /** Prints in the light colours, from a dark page too. Default `true`. */
  light?: boolean | undefined;
  /** Called first, to open what is folded or load the rest. The hook waits for it and its render. */
  onBefore?: (() => void | Promise<void>) | undefined;
}

export interface UsePrintReturn {
  /** Opens the dialog. The promise settles once it was opened, or in some browsers closed again. */
  print: () => Promise<void>;
  /** `true` from `print()` until the dialog is closed. */
  printing: boolean;
}

/** How long pictures and fonts may take, in ms. */
const PATIENCE = 10_000;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(`Glowyx UI: ${message}`);
}

/**
 * `path` is on every element round the one to print, `area` on that one. The path is made of plain
 * boxes in the flow, since a page break goes through nothing else, and what stands beside it is gone.
 */
const paperRules = `@media print {
[data-glowyx-print=path] > :not([data-glowyx-print]), :host > :not([data-glowyx-print]),
[data-glowyx-print=path]::before, [data-glowyx-print=path]::after, ::backdrop { display: none !important }
[data-glowyx-print=path] {
  display: block !important; position: static !important; float: none !important;
  width: auto !important; min-width: 0 !important; max-width: none !important;
  height: auto !important; min-height: 0 !important; max-height: none !important;
  margin: 0 !important; padding: 0 !important; border: 0 !important; columns: auto !important;
  place-items: normal !important; place-self: normal !important;
  overflow: visible !important; contain: none !important; content-visibility: visible !important;
  transform: none !important; translate: none !important; rotate: none !important; scale: none !important;
  opacity: 1 !important; visibility: visible !important; filter: none !important;
  backdrop-filter: none !important; clip-path: none !important; mask: none !important;
  background: none !important; box-shadow: none !important; outline: 0 !important;
  transition: none !important;
}
[data-glowyx-print=area] {
  position: relative !important; inset: auto !important; float: none !important;
  max-height: none !important; transform: none !important; translate: none !important;
  rotate: none !important; scale: none !important;
  place-self: normal !important; transition: none !important;
}
[data-glowyx-print-scrolls] { height: auto !important; overflow: visible !important }
[data-glowyx-print-text] { font-size: 0 !important; line-height: 0 !important }
}`;

/** While colours change to light and back: a print would catch them halfway. */
const stillRules = "*, ::before, ::after { transition: none !important }";

/** White paper, also where a theme switch has written the mode into a style of the html element. */
const lightRules = "@media print { [data-glowyx-print] { color-scheme: light !important } }";

/** The element round this one as the page is drawn, out of slots and shadow roots too. */
function around(element: Element): Element | null {
  if (element.assignedSlot) return element.assignedSlot;
  const parent = element.parentNode;
  return parent instanceof ShadowRoot ? parent.host : element.parentElement;
}

const hasOwnText = (element: Element) =>
  [...element.childNodes].some(
    (node) => node.nodeType === Node.TEXT_NODE && node.nodeValue?.trim(),
  );

/** The `size` and `margin` of the sheet. CSS has no sheet as long as its content, so it is measured. */
function pageRule(element: HTMLElement, path: Element[], options: UsePrintOptions): string {
  const { page } = options;
  let { margin } = options;
  let size = page;
  const width = /^\s*(\S+)\s+auto\s*$/.exec(page ?? "")?.[1];
  if (width) {
    margin ??= "0";
    const sheet = element.ownerDocument.createElement("div");
    sheet.style.cssText = `position:absolute;visibility:hidden;box-sizing:border-box;width:${width};padding:${margin}`;
    element.ownerDocument.body.append(sheet);
    const style = getComputedStyle(sheet);
    const px = (value: string) => Number.parseFloat(value) || 0;
    const room = sheet.offsetWidth - px(style.paddingLeft) - px(style.paddingRight);
    const rest = px(style.paddingTop) + px(style.paddingBottom);
    sheet.remove();
    // As wide as on paper for a moment, which nobody sees. Boxes around it may scroll back by it.
    const before = element.style.cssText;
    // What is only for paper has no height on the screen.
    const hidden = [element, ...path].flatMap((el) =>
      "style" in el && getComputedStyle(el).display === "none"
        ? [{ style: (el as HTMLElement).style, css: (el as HTMLElement).style.cssText }]
        : [],
    );
    for (const { style } of hidden) style.setProperty("display", "block", "important");
    const scrolled = path.map((el) => [el, el.scrollLeft, el.scrollTop] as const);
    element.style.cssText += `;position:absolute!important;width:${room}px!important;height:auto!important;max-height:none!important;transition:none!important`;
    const height = Math.max(element.offsetHeight, element.scrollHeight);
    for (const { style, css } of hidden) style.cssText = css;
    element.style.cssText = before;
    for (const [el, left, top] of scrolled) {
      if (el.scrollLeft !== left) el.scrollLeft = left;
      if (el.scrollTop !== top) el.scrollTop = top;
    }
    // One more, or a rounded line falls onto a second sheet.
    size = `${width} ${Math.ceil(height + rest) + 1}px`;
  }
  return size || margin
    ? `@page { ${size ? `size: ${size};` : ""} ${margin ? `margin: ${margin}` : ""} }`
    : "";
}

/** Marks what is to be printed. Returns what takes everything back. */
function prepare(element: HTMLElement, options: UsePrintOptions): () => void {
  const page = element.ownerDocument;
  const marked: [Element, string][] = [];
  const mark = (el: Element, name: string, value = "") => {
    el.setAttribute(name, value);
    marked.push([el, name]);
  };

  const path: Element[] = [];
  for (let el = around(element); el; el = around(el)) path.push(el);
  const sheetRule = pageRule(element, path, options);

  const own = getComputedStyle(element);
  if (/auto|scroll/.test(own.overflowY)) mark(element, "data-glowyx-print-scrolls");
  let restoreText = "";
  for (const el of path) {
    if (!hasOwnText(el)) continue;
    // Bare words are no element that could be hidden: they shrink to nothing, and the element
    // between them keeps its own size.
    restoreText = `@media print { [data-glowyx-print=area] { font-size: ${own.fontSize} !important; line-height: ${own.lineHeight} !important } }`;
    mark(el, "data-glowyx-print-text");
  }
  mark(element, "data-glowyx-print", "area");
  for (const el of path) mark(el, "data-glowyx-print", "path");

  const dark =
    options.light === false
      ? []
      : [element, ...path, ...element.querySelectorAll(".dark")].filter((el) =>
          el.classList.contains("dark"),
        );

  // A rule reaches no further than its own tree, and only the page's own may say the paper.
  const roots = new Set([page, ...[element, ...path].map((el) => el.getRootNode())]);
  const styles = [...roots].map((root) => {
    const style = page.createElement("style");
    style.textContent = [
      paperRules,
      restoreText,
      root === page ? sheetRule : "",
      dark.length > 0 ? stillRules : "",
      options.light === false ? "" : lightRules,
    ].join("\n");
    (root === page ? page.head : root).appendChild(style);
    return style;
  });
  for (const el of dark) el.classList.remove("dark");

  const before = page.title;
  const { title } = options;
  if (title) page.title = title;

  return () => {
    if (title && page.title === title) page.title = before;
    for (const el of dark) el.classList.add("dark");
    // The colours are back before anything may fade again.
    if (dark.length > 0) void own.color;
    for (const style of styles) style.remove();
    for (const [el, name] of marked) el.removeAttribute(name);
  };
}

/** Pictures that wait for scrolling, those still on their way, and fonts. */
async function loaded(element: HTMLElement): Promise<void> {
  const page = element.ownerDocument;
  const waits = Array.from(element.querySelectorAll("img"), (img) => {
    if (img.getAttribute("loading") === "lazy") img.setAttribute("loading", "eager");
    if (img.complete) return undefined;
    return new Promise((done) => {
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    });
  });
  // A font is asked for when the text that needs it is laid out.
  element.getBoundingClientRect();
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    Promise.all([...waits, page.fonts?.ready]),
    new Promise((done) => {
      timer = setTimeout(done, PATIENCE);
    }),
  ]);
  clearTimeout(timer);
}

/** Ends the print before, whose marks may still stand in Safari. There is one page to print. */
let endLast: (() => void) | undefined;

/** Opens the dialog, and calls `onEnd` when the page is as it was. */
function openDialog(element: HTMLElement, options: UsePrintOptions, onEnd: () => void): void {
  const view = element.ownerDocument.defaultView;
  if (!view) {
    onEnd();
    return;
  }
  const restore = prepare(element, options);
  const end = () => {
    if (endLast !== end) return;
    endLast = undefined;
    view.removeEventListener("afterprint", end);
    view.removeEventListener("pointerdown", end, true);
    view.removeEventListener("keydown", end, true);
    restore();
    onEnd();
  };
  endLast = end;
  // Safari, and every browser on an iPhone, says that it is over while the dialog still draws. The
  // page gets no key and no pointer before the dialog has gone, there as in a web view without one.
  if (!view.navigator.vendor.startsWith("Apple")) view.addEventListener("afterprint", end);
  try {
    view.print();
  } catch (error) {
    end();
    throw error;
  }
  if (endLast !== end) return;
  view.addEventListener("pointerdown", end, true);
  view.addEventListener("keydown", end, true);
}

/**
 * Prints the element of `ref` alone, as it looks, by hiding the rest of the page on paper. Nothing is
 * copied, so fonts, canvases and what people typed are there, also from inside a dialog.
 */
export function usePrint(
  ref: RefObject<HTMLElement | null>,
  options: UsePrintOptions = {},
): UsePrintReturn {
  const [printing, setPrinting] = useState(false);
  const [turn, setTurn] = useState(0);
  const running = useRef<Promise<void> | null>(null);
  const rendered = useRef<(() => void) | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // React has drawn all that was asked for before `turn`. Unmounted, there is nothing to wait for.
  // biome-ignore lint/correctness/useExhaustiveDependencies: turn is what it waits for.
  useEffect(() => {
    const go = () => {
      rendered.current?.();
      rendered.current = null;
    };
    go();
    return go;
  }, [turn]);

  // What onBefore has loaded may be in the title.
  const newest = useStableCallback(() => options);
  const work = useStableCallback(async () => {
    let open = false;
    setPrinting(true);
    try {
      await options.onBefore?.();
      if (!mounted.current) return;
      await new Promise<void>((done) => {
        rendered.current = done;
        setTurn((last) => last + 1);
      });
      if (!mounted.current) return;
      const element = ref.current;
      if (!element?.isConnected) {
        warn("usePrint found no element to print: its ref is empty.");
        return;
      }
      await loaded(element);
      if (!element.isConnected) return;
      // The print before may be this hook's own, and its end says that nothing prints.
      endLast?.();
      setPrinting(true);
      open = true;
      openDialog(element, newest(), () => setPrinting(false));
    } finally {
      if (!open) setPrinting(false);
    }
  });

  const print = useStableCallback(() => {
    // A second press while the first is still loading.
    running.current ??= work().finally(() => {
      running.current = null;
    });
    return running.current;
  });

  return { print, printing };
}
