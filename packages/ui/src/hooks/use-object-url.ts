"use client";

import { useEffect, useLayoutEffect, useState } from "react";

/** A layout effect does nothing on a server, and React 18 complains about it there. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/**
 * An address for a file, for `src` or `href`, given back to the browser when the file changes or the
 * component goes. A string comes back as it is, so one prop can take a file or an address.
 * `undefined` on the server, in the first render and without a file; the address is there before the
 * browser paints. Keep a Blob you make yourself in `useMemo` or state: one made in render is a new
 * one each time, and so is its address, until React stops with "Maximum update depth exceeded".
 */
export function useObjectUrl(source: Blob | string | null | undefined): string | undefined {
  const blob = typeof source === "string" ? undefined : (source ?? undefined);
  const [url, setUrl] = useState<string>();

  // Not while rendering: a render that React throws away would leave its address behind for good.
  // Before the paint, so that a new file's name never stands beside the old one's picture.
  useBrowserLayoutEffect(() => {
    if (!blob) {
      // Or the next file would begin with an address that no longer works.
      setUrl(undefined);
      return;
    }
    const made = URL.createObjectURL(blob);
    setUrl(made);
    // A moment later: by then the next address is in the page, and the press on a link that also
    // closes what the link is in has reached the browser. `?.`: a test may have taken its stand-in back.
    return () => {
      setTimeout(() => URL.revokeObjectURL?.(made));
    };
  }, [blob]);

  if (typeof source === "string") return source;
  return blob && url;
}
