"use client";

import { useSyncExternalStore } from "react";
import { mediaStore } from "../lib/media-store.js";

export interface UseMediaQueryOptions {
  /** The answer on a server and while a server-rendered page wakes up. Default `false`. */
  server?: boolean | undefined;
}

/**
 * Whether a media query matches, such as `"(min-width: 48rem)"` or `"print"`. The component draws
 * again when the answer changes. All that ask the same query share one listener.
 *
 * Nobody knows the window on a server, so a page that a server drew begins with `server` and puts
 * itself right before it is painted again. To show or hide something by width, CSS is better.
 */
export function useMediaQuery(
  query: string,
  { server = false }: UseMediaQueryOptions = {},
): boolean {
  const { subscribe, matches } = mediaStore(query);
  return useSyncExternalStore(subscribe, matches, () => server);
}
