"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

/** `"idle"` while it is off, `"done"` when every file has settled, be it there or not. */
export type PreloadStatus = "idle" | "loading" | "done";

export interface PreloadFile {
  /** Where the file is. The same file twice is loaded once and counted once. */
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
   * Called once for a list, with the addresses that did not come, when its last file has settled.
   * Not called for an empty list.
   */
  onDone?: ((failed: readonly string[]) => void) | undefined;
}

export interface UsePreloadReturn {
  /** `"idle"` while it is off, `"done"` when every file has settled. */
  status: PreloadStatus;
  /** How many of the files are there. */
  loaded: number;
  /** How many files there are, the same one counted once. */
  total: number;
  /** The addresses that did not come, in the order of the list. */
  failed: readonly string[];
}

/** Asks the browser for one file. Fails when it doesn't come. */
async function load({ src, as, family }: PreloadFile): Promise<void> {
  if (as === "font") {
    // Without a name nothing on the page could use it, so it isn't asked for.
    if (!family) throw new Error("A font needs a family.");
    document.fonts.add(await new FontFace(family, `url(${JSON.stringify(src)})`).load());
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const fail = () => reject(new Error(`${src} didn't come.`));
    if (as === "image") {
      const image = new Image();
      image.onload = () => resolve();
      image.onerror = fail;
      image.src = src;
      return;
    }
    const sound = new Audio();
    sound.preload = "auto";
    sound.oncanplaythrough = () => resolve();
    sound.onerror = fail;
    sound.src = src;
  });
}

/** The same file named twice is one. */
const nameOf = ({ src, as, family }: PreloadFile) => JSON.stringify([src, as, family]);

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
  // As text, so that a new array of the same files is the same list.
  const names = JSON.stringify([...new Set(files.map(nameOf))]);
  const list = useMemo(
    () =>
      (JSON.parse(names) as string[]).map((name) => {
        const [src, as, family] = JSON.parse(name) as [string, PreloadFile["as"], string | null];
        return { name, file: { src, as, family: family ?? undefined } };
      }),
    [names],
  );
  /** Whether each file came, by its name. Kept when the list changes, so that none is fetched twice. */
  const [came, setCame] = useState<ReadonlyMap<string, boolean>>(() => new Map());
  const flying = useRef(new Set<string>());
  const told = useRef(new Set<string>());
  const tell = useStableCallback(onDone);

  useEffect(() => {
    if (!enabled) return;
    for (const { name, file } of list) {
      if (flying.current.size >= Math.max(1, atOnce)) return;
      if (came.has(name) || flying.current.has(name)) continue;
      flying.current.add(name);
      const settle = (isThere: boolean) => {
        flying.current.delete(name);
        setCame((last) => new Map(last).set(name, isThere));
      };
      load(file).then(
        () => settle(true),
        () => settle(false),
      );
    }
  }, [enabled, list, atOnce, came]);

  const loaded = list.filter(({ name }) => came.get(name)).length;
  const isDone = list.every(({ name }) => came.has(name));
  const failed = list.filter(({ name }) => came.get(name) === false).map(({ file }) => file.src);

  useEffect(() => {
    if (!enabled || !isDone || list.length === 0 || told.current.has(names)) return;
    told.current.add(names);
    tell(list.filter(({ name }) => !came.get(name)).map(({ file }) => file.src));
  }, [enabled, isDone, list, names, came, tell]);

  const status = !enabled ? "idle" : isDone ? "done" : "loading";
  return { status, loaded, total: list.length, failed };
}
