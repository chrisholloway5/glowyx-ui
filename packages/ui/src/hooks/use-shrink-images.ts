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
   * What to write for a photo. Whatever may be transparent, such as a PNG, becomes WebP: JPEG can't be.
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

/** Whether it moves. A canvas would keep its first picture alone. */
async function isMoving(file: File, type: string) {
  if (/gif/.test(type)) return true;
  if (!/png|webp|avif/.test(type)) return false;
  // What says so stands before the first picture.
  const head = new TextDecoder("latin1").decode(await file.slice(0, 65_536).arrayBuffer());
  return (
    (head.startsWith("WEBPVP8X", 8) && (head.charCodeAt(20) & 2) > 0) ||
    head.startsWith("ftypavis", 4) ||
    (/png/.test(type) && head.slice(0, head.indexOf("IDAT")).includes("acTL"))
  );
}

/** One picture. Written again at the same size, too: the quality alone makes most photos much smaller. */
async function shrinkOne(
  original: File,
  { maxSide = 2048, quality = 0.8, type: photoType = "image/jpeg" }: UseShrinkImagesOptions,
): Promise<ShrunkImage> {
  const asItIs = { file: original, original, changed: false };
  // Windows often doesn't know the photos of an iPhone.
  const type = original.type || (/\.hei[cf]$/i.test(original.name) ? "image/heic" : "");
  // An SVG would be no drawing any more.
  if (!/^image\/(?!svg)/.test(type)) return asItIs;
  try {
    if (await isMoving(original, type)) return asItIs;
    const isPhoto = /jpe?g|hei[cf]|bmp/.test(type);
    const blob = await exportImage(original, {
      maxSide,
      quality,
      type: isPhoto ? photoType : "image/webp",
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
    const results: ShrunkImage[] = [];

    const work = (async () => {
      await before;
      for (const file of all) {
        signal?.throwIfAborted();
        // Nobody waits for the rest any more, and the phone has better things to do.
        const image = isGone.current
          ? { file, original: file, changed: false }
          : await shrinkOne(file, options);
        signal?.throwIfAborted();
        results.push(image);
        add(1, 0);
      }
    })();
    const end = () => {
      if (last.current !== mine) return;
      last.current = undefined;
      setCount(null);
    };
    // The next call waits until the picture is let go of, also when this one was called off.
    const mine = work.then(end, end);
    last.current = mine;
    add(0, all.length);

    let callOff = () => {};
    const calledOff = new Promise<never>((_, reject) => {
      callOff = () => {
        // What was called off won't come.
        add(0, results.length - all.length);
        reject(signal?.reason);
      };
    });
    signal?.addEventListener("abort", callOff);
    try {
      await Promise.race([mine, calledOff]);
    } finally {
      signal?.removeEventListener("abort", callOff);
    }
    return results;
  });

  return { shrink, pending: count !== null, ...(count ?? rest) };
}
