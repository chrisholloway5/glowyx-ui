"use client";

import { useEffect, useRef, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

/** `"idle"` while it is off, `"done"` when every file has settled, be it there or not. */
export type PreloadStatus = "idle" | "loading" | "done";

export interface PreloadFile {
  /** Where the file is. The same address twice is loaded once and counted once. */
  src: string;
  /** How the browser fetches it: a picture, a sound, or a font. */
  as: "image" | "audio" | "font";
  /** The name the font is to be known by. A font needs it; without one the file counts as failed. */
  family?: string | undefined;
}

export interface UsePreloadOptions {
  /** Set false to start nothing. Default `true`. */
  enabled?: boolean | undefined;
  /** How many files load at the same time, never fewer than one. Default `4`. */
  atOnce?: number | undefined;
  /**
   * Called once, with the addresses that did not come, when the last file of the list has settled.
   * Not called for an empty list.
   */
  onDone?: ((failed: readonly string[]) => void) | undefined;
}

export interface UsePreloadReturn {
  /** `"idle"` while it is off, `"done"` when every file has settled. */
  status: PreloadStatus;
  /** How many of the files are there. */
  loaded: number;
  /** How many files there are, the same address counted once. */
  total: number;
  /** The addresses that did not come, in the order of the list. */
  failed: readonly string[];
}

/** Asks the browser for one file, and says whether it came. Never throws. */
function load(file: PreloadFile): Promise<boolean> {
  if (file.as === "image") {
    return new Promise<boolean>((resolve) => {
      const image = new Image();
      image.onload = () => resolve(true);
      image.onerror = () => resolve(false);
      image.src = file.src;
    });
  }
  if (file.as === "audio") {
    return new Promise<boolean>((resolve) => {
      const audio = new Audio();
      audio.preload = "auto";
      audio.addEventListener("canplaythrough", () => resolve(true), { once: true });
      audio.addEventListener("error", () => resolve(false), { once: true });
      audio.src = file.src;
    });
  }
  // A font without a name can't be added to document.fonts, so it is never asked for.
  if (!file.family) return Promise.resolve(false);
  const face = new FontFace(file.family, `url(${JSON.stringify(file.src)})`);
  return face.load().then(
    () => {
      document.fonts?.add(face);
      return true;
    },
    () => false,
  );
}

/** The same address once is the same file once, however many times it is named. */
function once(files: readonly PreloadFile[]): readonly PreloadFile[] {
  const seen = new Set<string>();
  const list: PreloadFile[] = [];
  for (const file of files) {
    if (seen.has(file.src)) continue;
    seen.add(file.src);
    list.push(file);
  }
  return list;
}

/** What the list holds, so that a new array of the same files is the same list. */
function nameOf(files: readonly PreloadFile[]): string {
  return files.map((file) => [file.as, file.src, file.family ?? ""].join(":")).join(";");
}

function countSettled(files: readonly PreloadFile[], settled: ReadonlyMap<string, boolean>) {
  let count = 0;
  for (const file of files) if (settled.get(file.src) === true) count += 1;
  return count;
}

/**
 * Loads pictures, sounds and fonts ahead of the moment they are needed, and says how far it has gone.
 * A picture is there at its load event, a sound at "canplaythrough", a font once it is added to
 * `document.fonts`. A file that does not come counts as settled, so one missing picture never holds
 * up the page. The list is compared by its contents: a new array of the same files starts nothing
 * again, and a changed list keeps what is already there and loads only what is new.
 */
export function usePreload(
  files: readonly PreloadFile[],
  { enabled = true, atOnce = 4, onDone }: UsePreloadOptions = {},
): UsePreloadReturn {
  const name = nameOf(files);
  // Kept from one render to the next, so that the same files are the same list however the array was made.
  const kept = useRef<{ name: string; files: readonly PreloadFile[] }>({ name: "?", files: [] });
  if (kept.current.name !== name) kept.current = { name, files: once(files) };
  const list = kept.current.files;

  // What has settled, by address: true when it is there, false when it did not come. Kept when the
  // list changes, so that a file that is there is never fetched twice.
  const settled = useRef(new Map<string, boolean>());
  const flying = useRef(new Set<string>());
  const alive = useRef(false);
  const told = useRef(new Set<string>());
  // Nothing is read from it: it is only here to render again when a file settles.
  const [, setVersion] = useState(0);

  const live = useRef({ enabled, atOnce, list });
  live.current = { enabled, atOnce, list };

  const done = useStableCallback(onDone);

  // Everything it reads comes from a ref, so the copy a load began with is as good as the newest.
  const start = (): void => {
    if (!alive.current) return;
    const now = live.current;
    if (!now.enabled) return;
    const waiting = now.list.filter(
      (file) => !settled.current.has(file.src) && !flying.current.has(file.src),
    );
    let next = 0;
    const begin = (): void => {
      const file = waiting[next];
      if (!file) return;
      next += 1;
      flying.current.add(file.src);
      void load(file).then((came) => {
        flying.current.delete(file.src);
        settled.current.set(file.src, came);
        // An answer that comes after the component is gone changes nothing.
        if (alive.current) setVersion((count) => count + 1);
        start();
      });
    };
    for (let count = flying.current.size; count < Math.max(1, now.atOnce); count += 1) begin();
  };

  // After every render, and so takes in a list that has changed and `enabled` turned back on. It
  // starts nothing twice: what is settled or on its way is left alone.
  useEffect(() => {
    alive.current = true;
    start();
    return () => {
      alive.current = false;
    };
  });

  const allSettled = list.every((file) => settled.current.has(file.src));
  const failed = list
    .filter((file) => settled.current.get(file.src) === false)
    .map((file) => file.src);

  useEffect(() => {
    if (!enabled || list.length === 0 || !allSettled || told.current.has(name)) return;
    told.current.add(name);
    done?.(list.filter((file) => settled.current.get(file.src) === false).map((file) => file.src));
  }, [allSettled, done, enabled, list, name]);

  const status: PreloadStatus = !enabled
    ? "idle"
    : list.length === 0 || allSettled
      ? "done"
      : "loading";

  return { status, loaded: countSettled(list, settled.current), total: list.length, failed };
}
