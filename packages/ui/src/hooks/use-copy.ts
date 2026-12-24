"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type CopySource, copyText } from "../lib/copy-text.js";
import { useStableCallback } from "./use-stable-callback.js";

/** `"copying"` only while text is being fetched: text that is there is copied within a frame. */
export type CopyStatus = "idle" | "copying" | "copied" | "failed";

export interface UseCopyOptions {
  /**
   * How long `"copied"` and `"failed"` stay, in milliseconds. `Infinity` keeps them until `reset()`.
   * Default `2000`.
   */
  resetAfter?: number | undefined;
}

export interface UseCopyReturn {
  /**
   * Copies text, `{ text, html }` or what a function fetches. Call it in the press itself. Resolves to
   * `true` only if the text is on the clipboard, and never rejects. `near` is the button that was
   * pressed: some browsers need it inside a dialog.
   */
  copy: (source: CopySource, options?: { near?: Element | undefined }) => Promise<boolean>;
  /** How the last copy went. */
  status: CopyStatus;
  /** Short for `status === "copied"`. */
  copied: boolean;
  /** Back to `"idle"` at once. A copy under way still ends, but says nothing any more. */
  reset: () => void;
}

const RESET_AFTER = 2000;
/** The longest a browser's timer waits, 24 days. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;

/**
 * Copies text and tells for two seconds whether it worked. `copied` turns `true` only once the text
 * is on the clipboard.
 */
export function useCopy({ resetAfter = RESET_AFTER }: UseCopyOptions = {}): UseCopyReturn {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Goes up with each copy: only the last one counts. */
  const turn = useRef(0);
  /** The copy whose end is shown. 0 for none. */
  const shown = useRef(0);

  const reset = useCallback(() => {
    clearTimeout(timer.current);
    shown.current = 0;
    setStatus("idle");
  }, []);

  // The copy itself goes on, so that a menu which closes on the press still copies.
  useEffect(() => reset, [reset]);

  const copy = useStableCallback(
    async (source: CopySource, options?: { near?: Element | undefined }) => {
      turn.current += 1;
      const mine = turn.current;
      shown.current = mine;
      let from = source;
      if (typeof source === "function") {
        clearTimeout(timer.current);
        setStatus("copying");
        // An older text that arrives late must not take the place of a newer one on the clipboard.
        from = async () => {
          const text = await source();
          if (turn.current !== mine) throw new Error("Glowyx UI: a newer copy took over.");
          return text;
        };
      }
      const done = await copyText(from, options);
      if (shown.current === mine) {
        clearTimeout(timer.current);
        setStatus(done ? "copied" : "failed");
        const stay = resetAfter >= 0 ? resetAfter : RESET_AFTER;
        if (stay <= LONGEST) timer.current = setTimeout(reset, stay);
      }
      return done;
    },
  );

  return { copy, status, copied: status === "copied", reset };
}
