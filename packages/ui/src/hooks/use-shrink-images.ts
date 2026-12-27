"use client";

import { useEffect, useRef, useState } from "react";
import { exportImage } from "../lib/image-export.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseShrinkImagesOptions {
  /** The longest side of a new picture, in pixels. None is made larger. Default `2048`. */
  maxSide?: number | undefined;
  /** How well a new picture is kept, from 0 to 1. Default `0.8`. */
  quality?: number | undefined;
  /**
   * What to write. JPEG has no transparency, so a PNG, a WebP or an AVIF becomes WebP instead.
   * Default `"image/jpeg"`.
   */
  type?: "image/jpeg" | "image/webp" | undefined;
}

export interface ShrunkImage {
  /** The smaller file, or the one you gave when it was left as it is. */
  file: File;
  /** The one you gave. */
  original: File;
  /** Whether `file` is a new one. */
  changed: boolean;
  /** Why the browser couldn't read it, such as a HEIC photo outside Safari. */
  error?: unknown | undefined;
}

export interface UseShrinkImagesReturn {
  /**
   * Makes the pictures among the files smaller, one after the other, and gives all of them back in the
   * same order. Rejects only when its `signal` is aborted.
   */
  shrink: (
    files: Iterable<File>,
    options?: { signal?: AbortSignal | undefined },
  ) => Promise<ShrunkImage[]>;
  /** Whether it is at work. */
  pending: boolean;
  /** How many files are ready, of all that it was given since it began. 0 at rest. */
  done: number;
  /** How many files there are. 0 at rest. */
  total: number;
}

const endings: Readonly<Record<string, string>> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** One picture. Written again at the same size, too: the quality alone makes most photos much smaller. */
async function shrinkOne(
  original: File,
  { maxSide = 2048, quality = 0.8, type = "image/jpeg" }: UseShrinkImagesOptions,
): Promise<ShrunkImage> {
  const asItIs = { file: original, original, changed: false };
  // A GIF would stop moving, and an SVG would be no drawing any more.
  if (!/^image\/(?!gif|svg)/.test(original.type)) return asItIs;
  try {
    const mayBeClear = /png|webp|avif/.test(original.type);
    const blob = await exportImage(original, {
      maxSide,
      quality,
      type: mayBeClear ? "image/webp" : type,
    });
    if (blob.size >= original.size) return asItIs;
    // The type of what came back: a browser that can't write WebP has written something else.
    const name = `${original.name.replace(/\.[^.]*$/, "")}.${endings[blob.type] ?? "img"}`;
    const { lastModified } = original;
    return {
      file: new File([blob], name, { type: blob.type, lastModified }),
      original,
      changed: true,
    };
  } catch (error) {
    return { ...asItIs, error };
  }
}

const rest = { done: 0, total: 0 };

/**
 * Makes photos smaller in the browser before they are uploaded: one of 5 MB from a phone mostly becomes
 * less than one. One after the other, as a phone hasn't the memory for all at once.
 */
export function useShrinkImages(options: UseShrinkImagesOptions = {}): UseShrinkImagesReturn {
  const [count, setCount] = useState<{ done: number; total: number } | null>(null);
  const isGone = useRef(false);
  /** The call before, which the next one waits for. */
  const last = useRef<Promise<unknown> | undefined>(undefined);

  useEffect(() => {
    isGone.current = false;
    return () => {
      isGone.current = true;
    };
  }, []);

  const add = (done: number, total: number) =>
    setCount((now) => ({ done: (now?.done ?? 0) + done, total: (now?.total ?? 0) + total }));

  const shrink = useStableCallback<
    Parameters<UseShrinkImagesReturn["shrink"]>,
    Promise<ShrunkImage[]>
  >(async (files, { signal } = {}) => {
    signal?.throwIfAborted();
    const all = Array.from(files);
    const before = last.current;
    let settle = () => {};
    const mine = new Promise<void>((resolve) => {
      settle = resolve;
    });
    last.current = mine;
    add(0, all.length);

    const results: ShrunkImage[] = [];
    try {
      await before;
      for (const file of all) {
        signal?.throwIfAborted();
        // Nobody waits for the rest any more, and the phone has better things to do.
        results.push(
          isGone.current
            ? { file, original: file, changed: false }
            : await shrinkOne(file, options),
        );
        add(1, 0);
      }
      return results;
    } finally {
      // What was called off won't come.
      add(0, results.length - all.length);
      settle();
      if (last.current === mine) {
        last.current = undefined;
        setCount(null);
      }
    }
  });

  return { shrink, pending: count !== null, ...(count ?? rest) };
}
