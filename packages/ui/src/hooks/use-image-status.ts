"use client";

import {
  type RefCallback,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

/** A layout effect does nothing on a server, and React 18 complains about it there. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/** `"idle"` without an address, `"error"` when there is no picture at it. */
export type ImageStatus = "idle" | "loading" | "loaded" | "error";

export interface UseImageStatusOptions {
  /** Called with every new status, but not with the first one. */
  onStatusChange?: ((status: ImageStatus) => void) | undefined;
}

export interface UseImageStatusReturn {
  status: ImageStatus;
  /** These three go on the img. */
  ref: RefCallback<HTMLImageElement>;
  onLoad: (event: SyntheticEvent<HTMLImageElement>) => void;
  onError: (event: SyntheticEvent<HTMLImageElement>) => void;
}

/** Asks the browser whether a picture without a width can be drawn. Without `decode` it can't. */
async function canDraw(image: HTMLImageElement): Promise<boolean> {
  try {
    await image.decode();
    return true;
  } catch {
    return false;
  }
}

/**
 * Says whether the picture at `src` is loading, there or broken, by watching the img you draw. A
 * picture that was there, or broken, before React took over the page is noticed too. Give it the same
 * `src` as the img.
 */
export function useImageStatus(
  src: string | undefined,
  { onStatusChange }: UseImageStatusOptions = {},
): UseImageStatusReturn {
  const [seen, setSeen] = useState<{ src: string | undefined; status: ImageStatus }>({
    src,
    status: "loading",
  });
  // While rendering, not in an effect: the old picture's status is never shown with the new address.
  if (seen.src !== src) setSeen({ src, status: "loading" });
  const status = !src ? "idle" : seen.src === src ? seen.status : "loading";

  /** What is said about an address that has been replaced since is dropped. */
  const say = useCallback(
    (next: ImageStatus) =>
      setSeen((now) => (now.src === src && now.status !== next ? { src, status: next } : now)),
    [src],
  );
  const latest = useRef(say);
  useBrowserLayoutEffect(() => {
    latest.current = say;
  });

  const image = useRef<HTMLImageElement | null>(null);
  const isNew = useRef(false);
  const ref = useCallback((element: HTMLImageElement | null) => {
    // React also gives null and then the same element again, when somebody joins this with a ref of their own.
    if (!element || element === image.current) return;
    image.current = element;
    isNew.current = true;
  }, []);

  // Not in the ref itself, since `say` is only known to be this render's by now. Only a new element is
  // looked at: a new address on the same one fires its events, and we hear them. Before the paint, so
  // that a picture that is there already never shows as loading.
  useBrowserLayoutEffect(() => {
    const element = image.current;
    if (!isNew.current || !element) return;
    isNew.current = false;
    if (!element.complete) say("loading");
    else if (element.naturalWidth > 0) say("loaded");
    else if (src) {
      // Broken, or an SVG without a size of its own, or in some browsers a lazy picture that waits.
      canDraw(element).then((drawn) => {
        if (image.current === element && latest.current === say) say(drawn ? "loaded" : "error");
      });
    }
  });

  const told = useRef(status);
  useEffect(() => {
    if (told.current === status) return;
    told.current = status;
    onStatusChange?.(status);
  }, [status, onStatusChange]);

  const onLoad = useCallback(
    ({ currentTarget }: SyntheticEvent<HTMLImageElement>) => {
      // The event of the old address, when the next one is already on its way.
      if (currentTarget.currentSrc && !currentTarget.complete) return;
      say("loaded");
    },
    [say],
  );
  const onError = useCallback(
    ({ currentTarget }: SyntheticEvent<HTMLImageElement>) => {
      if (currentTarget.currentSrc && !currentTarget.complete) return;
      say("error");
    },
    [say],
  );

  return { status, ref, onLoad, onError };
}
