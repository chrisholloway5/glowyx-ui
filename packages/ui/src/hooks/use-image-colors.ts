"use client";

import type { CSSProperties } from "react";
import { useState } from "react";
import {
  type ImageColor,
  type ImageColors,
  imageColors,
  noImageColors,
} from "../lib/image-colors.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

/** For a client component. A server component imports it from `lib/image-colors`, or from the package. */
export { type ImageColor, type ImageColors, imageColors };

/**
 * `"idle"` without an address, `"blocked"` when the picture's site doesn't let this one read it, and
 * `"error"` when there is no picture at the address.
 */
export type ImageColorsStatus = "idle" | "loading" | "loaded" | "blocked" | "error";

export interface UseImageColorsOptions {
  /** How many colours at most. Default `5`. */
  count?: number | undefined;
  /**
   * How a picture of another site is asked for. Give the `<img>` beside it the same. With `null` it is
   * asked for without its site's leave, and can then not be read. Default `"anonymous"`.
   */
  crossOrigin?: "anonymous" | "use-credentials" | null | undefined;
  /**
   * What to show on the server, while the first picture loads, and when it can't be read: colours
   * worked out beforehand with `imageColors`. Without it, the theme's own surface and text.
   */
  fallback?: ImageColors | undefined;
}

export interface UseImageColorsReturn {
  status: ImageColorsStatus;
  /** The most colourful one that covers at least 5%, or `undefined` for a picture that is nearly grey. */
  main: string | undefined;
  /** The colours, the largest first. */
  colors: readonly ImageColor[];
  /**
   * For the `style` of a card: `--glowyx-image-color`, `--glowyx-image-surface` and
   * `--glowyx-image-ink`.
   */
  style: CSSProperties;
}

/** The side of the copy that is looked at, in px. */
const SIDE = 48;
/** How many results are kept. */
const KEPT = 300;

interface Result {
  status: "loaded" | "blocked" | "error";
  found?: ImageColors | undefined;
}

/** What was found, or a promise of it. The oldest comes first. */
const results = new Map<string, Result | Promise<Result>>();

function isElsewhere(src: string): boolean {
  try {
    const { origin, protocol } = new URL(src, document.baseURI);
    return protocol.startsWith("http") && origin !== location.origin;
  } catch {
    return false;
  }
}

async function look(
  src: string,
  count: number,
  crossOrigin: "anonymous" | "use-credentials" | null,
): Promise<Result> {
  const image = new Image();
  try {
    image.crossOrigin = crossOrigin;
    image.decoding = "async";
    image.src = src;
    await image.decode();
  } catch {
    // To a script, a site that doesn't allow it and a missing picture are the same. Asking once more
    // without its leave would tell them apart, and load the whole picture a second time.
    return { status: crossOrigin && isElsewhere(src) ? "blocked" : "error" };
  }
  const canvas = document.createElement("canvas");
  canvas.width = SIDE;
  canvas.height = SIDE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return { status: "error" };
  try {
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, SIDE, SIDE);
    const { data } = context.getImageData(0, 0, SIDE, SIDE);
    return { status: "loaded", found: imageColors(data, SIDE, SIDE, count) };
  } catch {
    return { status: "blocked" };
  }
}

function resultFor(
  key: string,
  src: string,
  count: number,
  crossOrigin: "anonymous" | "use-credentials" | null,
): Result | Promise<Result> {
  const known = results.get(key);
  if (known) return known;
  const coming = look(src, count, crossOrigin).then((result) => {
    // One that failed may work the next time somebody asks.
    if (result.status === "loaded") results.set(key, result);
    else results.delete(key);
    return result;
  });
  results.set(key, coming);
  const [oldest] = results.keys();
  if (results.size > KEPT && oldest !== undefined) results.delete(oldest);
  return coming;
}

interface Shown {
  key: string | undefined;
  status: ImageColorsStatus;
  found?: ImageColors | undefined;
}

const nothing: Shown = { key: undefined, status: "idle" };

/**
 * The main colours of the picture at `src`, and tones of them for a card: a surface with the picture's
 * hue, and a text colour that can be read on it. While the next picture loads, the last one's colours
 * stay. Results are kept for the visit, so the same address is looked at once.
 */
export function useImageColors(
  src: string | undefined,
  { count = 5, crossOrigin = "anonymous", fallback = noImageColors }: UseImageColorsOptions = {},
): UseImageColorsReturn {
  const [shown, setShown] = useState(nothing);
  const key = src ? `${count} ${crossOrigin} ${src}` : undefined;

  // Before the paint, so that a picture that is known already never shows without its colours.
  useIsomorphicLayoutEffect(() => {
    if (!src || !key) {
      setShown(nothing);
      return;
    }
    let isWanted = true;
    const show = (result: Result) => {
      if (isWanted) setShown({ key, ...result });
    };
    const result = resultFor(key, src, count, crossOrigin);
    if ("then" in result) result.then(show);
    else show(result);
    return () => {
      isWanted = false;
    };
  }, [key, src, count, crossOrigin]);

  const isAnswer = shown.key === key;
  const { main, colors, style } = (key && shown.found) || fallback;
  return { status: !key ? "idle" : isAnswer ? shown.status : "loading", main, colors, style };
}
