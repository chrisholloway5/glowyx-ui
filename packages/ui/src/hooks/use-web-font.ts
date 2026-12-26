"use client";

import { useSyncExternalStore } from "react";
import {
  asFont,
  begin,
  facesOf,
  fallbackOf,
  type LoadWebFontOptions,
  listeners,
  look,
  quoted,
  type WebFont,
} from "../lib/load-web-font.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useStableCallback } from "./use-stable-callback.js";

export { loadWebFont } from "../lib/load-web-font.js";

export interface UseWebFontOptions extends LoadWebFontOptions {
  /** `false` waits. Default `true`. */
  when?: boolean | undefined;
}

export type WebFontStatus = "idle" | "loading" | "ready" | "error";

export interface UseWebFontReturn {
  /**
   * `"idle"` while `when` is `false`. `"error"` when it can't be had: its file is missing, or there is no
   * source and the page doesn't have it.
   */
  status: WebFontStatus;
  /** For `style`: the fallback, and with the font in front of it once all of it is there. */
  fontFamily: string;
  /** Asks again after an error. */
  retry: () => void;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Loads a font when it is first needed and says when it is there. Until then, and when it can't be had,
 * `fontFamily` is the fallback, so that text can always be read.
 */
export function useWebFont(
  font: string | WebFont,
  { when = true, ...options }: UseWebFontOptions = {},
): UseWebFontReturn {
  const wanted = asFont(font);
  const isSystem = wanted.source === "system";
  const fallback = fallbackOf(wanted, options.fallback);
  const faces = facesOf(wanted, options);
  const first = when ? "loading" : "idle";

  // The status, and after it the font's name on the page.
  const state = useSyncExternalStore(
    subscribe,
    () => {
      const all = faces.map(look);
      if (all.some((face) => face?.status === "error")) return "error";
      if (all.every((face) => face?.status === "ready")) return `ready ${all[0]?.name}`;
      return first;
    },
    () => first,
  );

  const start = useStableCallback((again: boolean) => {
    if (isSystem || !document.fonts) return;
    for (const face of faces) begin(face, options.source, again);
  });
  const keys = faces.map(({ key }) => key).join();
  const hasSource = Boolean(options.source);
  // Before the paint: a font that is there already never shows its fallback. Other keys are another font.
  useIsomorphicLayoutEffect(() => {
    if (when) start(false);
  }, [when, keys, hasSource, start]);
  const retry = useStableCallback(() => start(true));

  if (isSystem) return { status: "ready", fontFamily: wanted.stack ?? fallback, retry };
  const isReady = state.startsWith("ready");
  return {
    status: isReady ? "ready" : (state as WebFontStatus),
    fontFamily: isReady ? `${quoted(state.slice(6))}, ${fallback}` : fallback,
    retry,
  };
}
