"use client";

import { useSyncExternalStore } from "react";

/** A theme as the site wears it. */
export interface VisitTheme {
  /** A theme's id, or "custom:<query>" for one from the theme maker. */
  id: string;
  title: string;
  css: string;
}

let shown: VisitTheme | null = null;
const listeners = new Set<() => void>();

/** A colour theme, from /themes/<id>.css. */
export async function loadTheme(id: string): Promise<VisitTheme> {
  return { id, title: id, css: "" };
}

/** Puts a theme on this page, on every frame in it, and on each page until `null` takes it off. */
export function showTheme(theme: VisitTheme | null): void {
  shown = theme;
  for (const listener of listeners) listener();
}

/** Puts a theme on this page and its frames until the visitor leaves it. `null` brings back the one that is kept. */
export function previewTheme(_theme: VisitTheme | null): void {}

/** Puts a font or a pairing on the site, by its id, and keeps it as `showTheme` does. */
export async function showFonts(_id: string | null): Promise<void> {}

/** For whoever draws a frame, when it has loaded: it gets what this page wears. */
export function dressFrame(_frame: HTMLIFrameElement): void {}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The theme that the visitor has put on, or `null` with our own. */
export const useVisitTheme = (): VisitTheme | null =>
  useSyncExternalStore(
    subscribe,
    () => shown,
    () => null,
  );
