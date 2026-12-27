"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "../lib/use-store.js";

/** The browser's own dropper. TypeScript's DOM library has no type for it. */
interface EyeDropper {
  open: (options: { signal: AbortSignal }) => Promise<{ sRGBHex: string }>;
}
type EyeDropperClass = new () => EyeDropper;

const findDropper = () => (window as Window & { EyeDropper?: EyeDropperClass }).EyeDropper;

/** Nothing to listen to: a browser has one or it hasn't. */
const never = () => () => {};
const onServer = () => false;

export interface UseEyeDropperReturn {
  /** Whether the browser has a dropper. `false` on a server and in the first render. */
  supported: boolean;
  /** Whether the dropper is open now. */
  picking: boolean;
  /**
   * Opens it. Resolves with the colour, such as `"#1e90ff"`, or with `null` when nothing was picked.
   * Call it in a press: browsers refuse it elsewhere, and then it rejects.
   */
  pick: () => Promise<string | null>;
  /** Ends the open one, and `pick()` resolves with `null`. */
  cancel: () => void;
}

async function ask(Dropper: EyeDropperClass, signal: AbortSignal) {
  try {
    return (await new Dropper().open({ signal })).sRGBHex;
  } catch (error) {
    // Escape and `cancel()` both end here, and neither is a fault.
    if (error instanceof DOMException && error.name === "AbortError") return null;
    throw error;
  }
}

/**
 * Picks a colour from anywhere on the screen with the browser's own dropper. Many browsers have
 * none, so show the button only when `supported` is true, and a field for the colour in any case.
 */
export function useEyeDropper(): UseEyeDropperReturn {
  const supported = useStore(never, () => Boolean(findDropper()), onServer);
  const [picking, setPicking] = useState(false);
  const open = useRef<{ end: AbortController; answer: Promise<string | null> } | null>(null);
  const isGone = useRef(false);

  const pick = useCallback(() => {
    // One at a time: a second press gets the answer of the one that is open.
    if (open.current) return open.current.answer;
    const Dropper = findDropper();
    // Called after something else that took its time, it may come too late for the component.
    if (!Dropper || isGone.current) return Promise.resolve(null);

    const end = new AbortController();
    const answer = ask(Dropper, end.signal).finally(() => {
      // After `cancel()` another one may be open already.
      if (open.current?.end !== end) return;
      open.current = null;
      setPicking(false);
    });
    open.current = { end, answer };
    setPicking(true);
    return answer;
  }, []);

  const cancel = useCallback(() => {
    const ended = open.current;
    open.current = null;
    setPicking(false);
    ended?.end.abort();
  }, []);

  useEffect(() => {
    isGone.current = false;
    return () => {
      isGone.current = true;
      cancel();
    };
  }, [cancel]);

  return { supported, picking, pick, cancel };
}
