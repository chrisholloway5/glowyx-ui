"use client";

import { useSyncExternalStore } from "react";
import { themeVersion } from "../../generated/theme-version";
import { titleOf, wornFont } from "../../theme/wear.ts";
import { withBasePath } from "../base-path";
import { FONTS_KEY, STYLE_ID, THEME_KEY } from "./keys";

/** A theme as the site wears it. */
export interface VisitTheme {
  /** A theme's id, or "custom:<query>" for one from the theme maker. */
  id: string;
  title: string;
  css: string;
}

type Slot = "theme" | "fonts";
const keys: Readonly<Record<Slot, string>> = { theme: THEME_KEY, fonts: FONTS_KEY };

/** Our own, which the site's stylesheet has already. */
export const ownTheme: VisitTheme = { id: "theme", title: "Glowyx theme", css: "" };

/** In a frame the page around it decides. */
const framed = () => typeof window !== "undefined" && window.self !== window.top;

/*
 * What is kept. The browser's storage is asked again when another tab has changed it. With storage
 * blocked it holds here, until the next page load.
 */
interface Kept extends VisitTheme {
  /** The version of the themes and the maker that made it. */
  v: string;
}

const kept: Record<Slot, Kept | null | undefined> = { theme: undefined, fonts: undefined };
const tried: Record<Slot, VisitTheme | null | undefined> = { theme: undefined, fonts: undefined };
const listeners = new Set<() => void>();

function read(slot: Slot): Kept | null {
  try {
    const found = JSON.parse(localStorage.getItem(keys[slot]) ?? "null") as Partial<Kept> | null;
    const { id, title, css, v } = found ?? {};
    return typeof id === "string" && typeof title === "string" && css
      ? { id, title, css, v: v ?? "" }
      : null;
  } catch {
    return null;
  }
}

/** What the visitor has put on. */
export function keptIn(slot: Slot): VisitTheme | null {
  if (typeof window === "undefined") return null;
  const known = kept[slot];
  if (known !== undefined) return known;
  const found = read(slot);
  kept[slot] = found;
  return found;
}

/** Keeps it for every page. `false`: this browser stores nothing, so it holds for this visit alone. */
function keep(slot: Slot, theme: VisitTheme | null): boolean {
  const next = theme && theme.id !== ownTheme.id ? { ...theme, v: themeVersion } : null;
  kept[slot] = next;
  try {
    if (next) localStorage.setItem(keys[slot], JSON.stringify(next));
    else localStorage.removeItem(keys[slot]);
    return true;
  } catch {
    return false;
  }
}

/** Writes the one <style> of a document, and of every frame in it. */
function dress(page: Document, css: string): void {
  let style = page.getElementById(STYLE_ID);
  if (!css) style?.remove();
  else {
    if (!style) {
      style = page.createElement("style");
      style.id = STYLE_ID;
      page.documentElement.append(style);
    }
    if (style.textContent !== css) style.textContent = css;
  }
  for (const frame of page.querySelectorAll("iframe")) {
    const inside = documentIn(frame);
    if (inside) dress(inside, css);
  }
}

/** A frame's document, or nothing while it loads or when it is another site's. */
function documentIn(frame: HTMLIFrameElement): Document | null {
  try {
    const page = frame.contentDocument;
    return page?.documentElement ? page : null;
  } catch {
    return null;
  }
}

/** The CSS of what this page wears: what is tried on, or else what is kept. */
const wornCss = () =>
  (["theme", "fonts"] as const)
    .map((slot) => (tried[slot] === undefined ? keptIn(slot) : tried[slot])?.css ?? "")
    .join("");

function draw(): void {
  if (framed()) return;
  dress(document, wornCss());
  const { dataset } = document.documentElement;
  if (keptIn("theme") || keptIn("fonts")) dataset.theme = "custom";
  else delete dataset.theme;
  for (const listener of listeners) listener();
}

/**
 * Draws a change that somebody asked for with a press: the new look spreads from what was pressed.
 * Without that, where a browser can't or a visitor wants less motion, it is there at once.
 */
function spread(): void {
  const root = document.documentElement;
  const still =
    document.visibilityState !== "visible" ||
    root.dataset.motion !== undefined ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !("startViewTransition" in document)) {
    draw();
    return;
  }
  const from = document.activeElement?.getBoundingClientRect();
  const inBody = document.activeElement !== document.body && from;
  root.style.setProperty("--dress-x", inBody ? `${from.x + from.width / 2}px` : "50vw");
  root.style.setProperty("--dress-y", inBody ? `${from.y + from.height / 2}px` : "0px");
  root.dataset.dressing = "";
  const { ready, finished } = document.startViewTransition(draw);
  // A second press skips the rest of the first one, which is no fault.
  ready.catch(() => {});
  finished
    .catch(() => {})
    .then(() => {
      delete root.dataset.dressing;
      root.style.removeProperty("--dress-x");
      root.style.removeProperty("--dress-y");
    });
}

let latestFonts = 0;

const fetched = new Map<string, Promise<string>>();

/** Said when a theme or font is asked for that the site doesn't have, or no longer. */
export class NotHere extends Error {}

/** A file of the site's own, once for each visit. One that fails is asked for again the next time. */
export function fetchText(path: string): Promise<string> {
  let text = fetched.get(path);
  if (!text) {
    text = fetch(withBasePath(path)).then((response) => {
      if (response.status === 404) throw new NotHere(path);
      if (!response.ok) throw new Error(`${path}: ${response.status}`);
      return response.text();
    });
    text.catch(() => fetched.delete(path));
    fetched.set(path, text);
  }
  return text;
}

/** An id is part of an address. */
const checked = (id: string) => {
  if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new NotHere(id);
  return id;
};

/** "font-pairing-many-languages" → "Many Languages", for a file that doesn't give its title. */
const titleFrom = (id: string) =>
  id
    .replace(/^(?:font-pairing|font|theme)-/, "")
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

/** A colour theme, from /themes/<id>.css. It rejects when the file can't be had. */
export async function loadTheme(id: string): Promise<VisitTheme> {
  if (id === ownTheme.id) return ownTheme;
  const css = await fetchText(`/themes/${checked(id)}.css`);
  return { id, title: titleOf(css) ?? titleFrom(id), css: css.replace(/^\/\*.*?\*\//, "") };
}

/** A font or a pairing, from /fonts/<id>.css. */
export async function loadFonts(id: string): Promise<VisitTheme> {
  const css = await fetchText(`/fonts/${checked(id)}.css`);
  // "Bookish Pairing" is Bookish where it stands beside a theme.
  const title = (titleOf(css) ?? titleFrom(id)).replace(/ pairing$/i, "");
  return { id, title, css: wornFont(css) };
}

/**
 * Puts a theme on this page, on every frame in it, and on each page from now on. `null`, or our own,
 * takes it off. `false`: this browser stores nothing, so it holds until the next page load.
 */
export function showTheme(theme: VisitTheme | null): boolean {
  tried.theme = undefined;
  const stored = keep("theme", theme);
  spread();
  return stored;
}

/** For the theme maker, whose page wears both already: keeps them as `showTheme` and `showFonts` do, but quietly. */
export function keepVisit(theme: VisitTheme | null, fonts: VisitTheme | null): boolean {
  latestFonts += 1;
  const stored = [keep("theme", theme), keep("fonts", fonts)];
  draw();
  return !stored.includes(false);
}

/** Puts a theme on this page and its frames until the visitor leaves it. `null` brings back the one that is kept. */
export function previewTheme(theme: VisitTheme | null): void {
  tried.theme = theme ?? undefined;
  draw();
}

/** The same with fonts, for the theme maker. "page" shows the site's own, whatever is kept. */
export function previewFonts(fonts: VisitTheme | "page" | null): void {
  tried.fonts = fonts === "page" ? null : (fonts ?? undefined);
  draw();
}

/** Puts a font or a pairing on the site, by its id, and keeps it as `showTheme` does. */
export async function showFonts(id: string | null): Promise<void> {
  latestFonts += 1;
  const mine = latestFonts;
  const fonts = id === null ? null : await loadFonts(id);
  // Somebody has pressed another one meanwhile.
  if (mine !== latestFonts) return;
  tried.fonts = undefined;
  keep("fonts", fonts);
  spread();
}

/** Takes the theme and the fonts off. */
export function clearVisit(): void {
  latestFonts += 1;
  for (const slot of ["theme", "fonts"] as const) {
    tried[slot] = undefined;
    keep(slot, null);
  }
  spread();
}

/** For whoever draws a frame, when it has loaded: it gets what this page wears. */
export function dressFrame(frame: HTMLIFrameElement): void {
  const page = documentIn(frame);
  if (page) dress(page, wornCss());
}

/**
 * Makes what is kept again when our themes or the maker have changed since. Until then the site wears
 * the old one, which is better than a flash of ours. A theme that is gone is taken off.
 */
export async function renewKept(): Promise<void> {
  if (framed()) return;
  await Promise.all(
    (["theme", "fonts"] as const).map(async (slot) => {
      const old = keptIn(slot) as Kept | null;
      if (!old || old.v === themeVersion) return;
      let made: VisitTheme | null;
      try {
        if (slot === "fonts") made = await loadFonts(old.id);
        else if (old.id.startsWith("custom:")) {
          const { themeFrom } = await import("../../theme/theme-from");
          made = await themeFrom(old.id.slice("custom:".length));
        } else made = await loadTheme(old.id);
      } catch (error) {
        // Offline, say: the next page load tries again.
        if (!(error instanceof NotHere)) return;
        made = null;
      }
      if (keptIn(slot) !== old) return;
      keep(slot, made);
      draw();
    }),
  );
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) addEventListener("storage", takeOver);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) removeEventListener("storage", takeOver);
  };
}

/** Another tab has changed it. */
function takeOver({ key }: StorageEvent): void {
  if (key !== null && key !== THEME_KEY && key !== FONTS_KEY) return;
  kept.theme = undefined;
  kept.fonts = undefined;
  draw();
}

/** The theme that the visitor has put on, or `null` with our own. A theme that is tried on doesn't count. */
export const useVisitTheme = (): VisitTheme | null =>
  useSyncExternalStore(
    subscribe,
    () => keptIn("theme"),
    () => null,
  );

/** The font or the pairing that the visitor has put on, or `null` with our own. */
export const useVisitFonts = (): VisitTheme | null =>
  useSyncExternalStore(
    subscribe,
    () => keptIn("fonts"),
    () => null,
  );
